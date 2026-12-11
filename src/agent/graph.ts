import { AIMessage, SystemMessage, type BaseMessage } from '@langchain/core/messages';
import { END, MessagesAnnotation, START, StateGraph } from '@langchain/langgraph';
import { ToolNode, toolsCondition } from '@langchain/langgraph/prebuilt';
import { ChatOpenAI } from '@langchain/openai';
import { buildSystemPrompt } from './prompt';
import { canRenderUi, isUiShown, renderUi } from './renderUi';
import { dataTools } from './tools';

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`В .env не задана переменная ${name}`);
  return value;
}

// Смотрим на все результаты последнего шага: инструментов могло быть несколько.
function afterTools({ messages }: { messages: BaseMessage[] }) {
  const lastCall = messages.findLastIndex((m) => AIMessage.isInstance(m));
  return messages.slice(lastCall + 1).some(isUiShown) ? END : 'agent';
}

function createGraph() {
  const llm = new ChatOpenAI({
    model: process.env.MODEL || 'qwen/qwen3.8-flash',
    apiKey: requireEnv('ROUTERAI_KEY'),
    configuration: { baseURL: requireEnv('BASE_URL') },
    temperature: 0,
    maxRetries: 2,
    timeout: 60_000,
  });
  const allTools = [...dataTools, renderUi];
  const llmWithUi = llm.bindTools(allTools);
  const llmTextOnly = llm.bindTools(dataTools);

  return new StateGraph(MessagesAnnotation)
    .addNode('agent', async ({ messages }) => {
      const withUi = canRenderUi(messages);
      const model = withUi ? llmWithUi : llmTextOnly;
      const system = new SystemMessage(buildSystemPrompt(withUi));
      return { messages: [await model.invoke([system, ...messages])] };
    })
    .addNode('tools', new ToolNode(allTools))
    .addEdge(START, 'agent')
    .addConditionalEdges('agent', toolsCondition)
    .addConditionalEdges('tools', afterTools, ['agent', END])
    .compile();
}

let graph: ReturnType<typeof createGraph> | undefined;

// Граф создаётся при первом запросе: во время сборки ключа может не быть.
export function getGraph() {
  graph ??= createGraph();
  return graph;
}
