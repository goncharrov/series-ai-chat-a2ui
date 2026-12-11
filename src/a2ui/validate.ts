import { randomUUID } from 'node:crypto';
import { MessageProcessor, STRICT_VALIDATION, type ComponentApi } from '@a2ui/web_core';
import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { CATALOG_ID, type A2uiComponent, type A2uiMessage } from '@shared/contract';
import { BASIC_COMPONENTS, CUSTOM_APIS, DATA_SCHEMAS } from './registry';

export type UiData = Record<string, unknown>;

// Тот же каталог, что на клиенте, но без React: только схемы.
const serverCatalog = basicCatalog.derive<ComponentApi>({
  catalogId: CATALOG_ID,
  components: [...BASIC_COMPONENTS, ...CUSTOM_APIS],
  functions: [],
});

// Описание компонентов для промпта собирается из тех же схем.
export const catalogForPrompt = JSON.stringify(serverCatalog.toJson().components);

function checkBindings(component: A2uiComponent, data: UiData, read: (path: string) => unknown) {
  const available = Object.keys(data).map((key) => `/${key}`);
  const hint = available.length
    ? `Доступные пути: ${available.join(', ')}.`
    : 'Данных пока нет: сначала вызови инструмент, который вернёт chartDataPath или cardPath.';

  // field — путь к полю внутри компонента, например "series.data".
  function checkObject(props: object, parent: string) {
    for (const [key, value] of Object.entries(props)) {
      const field = parent + key;
      if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'object' && item !== null) {
            checkObject(item, `${field}.`);
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        checkBinding(value, field);
      }
    }
  }

  function checkBinding(value: object, field: string) {
    const where = `Компонент "${component.id}", поле "${field}"`;

    if (!('@path' in value) || typeof value['@path'] !== 'string') {
      throw new Error(`${where}: объект допустим только в виде {"@path": "/..."}, а children — только список id.`);
    }

    const path = value['@path'];
    const found = path.startsWith('/') ? read(path) : undefined;
    if (found === undefined) {
      throw new Error(`${where}: по пути "${path}" нет данных. ${hint}`);
    }

    const schema = DATA_SCHEMAS[`${component.component}.${field}`];
    const fits = schema ? schema.safeParse(found).success : typeof found !== 'object';
    if (!fits) {
      throw new Error(`${where}: данные по пути "${path}" сюда не подходят.`);
    }
  }

  checkObject(component, '');
}

/** Собирает сообщение A2UI и проверяет его. При ошибке бросает Error. */
export function buildA2ui(components: A2uiComponent[], data: UiData): A2uiMessage[] {
  const surfaceId = `ui-${randomUUID()}`;
  const messages: A2uiMessage[] = [
    {
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: CATALOG_ID,
        components,
        dataModel: data,
      },
    },
  ];

  const processor = new MessageProcessor([serverCatalog], undefined, {
    validationConfig: STRICT_VALIDATION,
  });

  try {
    processor.processMessages(messages);
    const surface = processor.model.surfacesMap.get(surfaceId);
    for (const component of components) {
      checkBindings(component, data, (path) => surface?.dataModel.get(path));
    }
  } finally {
    processor.dispose();
  }

  return messages;
}
