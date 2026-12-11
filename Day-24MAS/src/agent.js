import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { gemini, mistralai, cohere } from "./ai.model.js";

/**
 * -------------------------------------------------------------
 * 1. LangGraph Multi-Agent State Definition
 * -------------------------------------------------------------
 * Shared state passed across all specialized agents in the graph.
 */
export const AgentState = Annotation.Root({
  task: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
  plan: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
  research: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
  code: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
  review: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
  finalResponse: Annotation({
    reducer: (prev, next) => next ?? prev,
    default: () => "",
  }),
});

/**
 * -------------------------------------------------------------
 * 2. Specialized Agent Nodes
 * -------------------------------------------------------------
 */

// Agent 1 (Main Agent / Orchestrator): Gemini Supervisor (Planning)
export async function supervisorNode(state) {
  console.log("\n[1. Gemini Main Agent] Planning & Task Decomposition...");
  const prompt = `You are the primary orchestrator agent in a multi-agent system.
Your job is to receive the user's task and create a concise plan for your specialist sub-agents:
- Research Agent (Mistral): Gather technical context, specifications, and edge cases.
- Code Agent (Cohere): Implement the clean, production-ready solution.
- Review Agent (Mistral): Validate correctness, edge cases, and security.

Task from user:
${state.task}

Provide a clear, concise bullet-point breakdown and requirements for each sub-agent.`;

  const response = await gemini.invoke(prompt);
  return { plan: response.content };
}

// Agent 2: Mistral Research Agent
export async function researchNode(state) {
  console.log("[2. Mistral Agent] Conducting Technical Research & Edge Cases...");
  const prompt = `You are the specialized Research Agent.
Provide a concise, focused technical research summary covering key requirements, algorithms, and critical edge cases.

Original Task:
${state.task}

Orchestrator Plan:
${state.plan}

Be concise, accurate, and direct to guide the coding agent effectively.`;

  const response = await mistralai.invoke(prompt);
  return { research: response.content };
}

// Agent 3: Cohere Code Generation Agent
export async function codeNode(state) {
  console.log("[3. Cohere Agent] Generating Code Implementation...");
  const prompt = `You are the specialized Code Generation Agent.
Write clean, efficient, and well-structured code addressing all requirements and edge cases.

Original Task:
${state.task}

Research & Edge Cases:
${state.research}

Provide the code implementation with brief explanations.`;

  const response = await cohere.invoke(prompt);
  return { code: response.content };
}

// Agent 4: Mistral Review & QA Agent
export async function reviewNode(state) {
  console.log("[4. Mistral Agent] Reviewing Code & Verifying Correctness...");
  const prompt = `You are the specialized Review & Quality Assurance Agent.
Critically review the generated code for correctness, security, logic errors, and edge cases.

Original Task:
${state.task}

Generated Code:
${state.code}

Research Context:
${state.research}

Provide a concise, actionable review pointing out strengths and any recommended improvements.`;

  const response = await mistralai.invoke(prompt);
  return { review: response.content };
}

// Agent 1 (Main Agent / Final Synthesizer): Gemini Orchestrator (Synthesis)
export async function orchestratorNode(state) {
  console.log("[5. Gemini Main Agent] Synthesizing Final Verified Output...");
  const prompt = `You are the primary orchestrator agent.
Review the work done by your specialist sub-agents and assemble the final, high-quality answer for the user.

Original Task:
${state.task}

Research Findings:
${state.research}

Generated Code:
${state.code}

Review & QA Feedback:
${state.review}

Synthesize everything into a complete, polished, and fully verified final response for the user.`;

  const response = await gemini.invoke(prompt);
  return { finalResponse: response.content };
}

/**
 * -------------------------------------------------------------
 * 3. LangGraph Workflow Construction
 * -------------------------------------------------------------
 */
const workflow = new StateGraph(AgentState)
  .addNode("supervisor", supervisorNode)
  .addNode("researcher", researchNode)
  .addNode("coder", codeNode)
  .addNode("reviewer", reviewNode)
  .addNode("orchestrator", orchestratorNode)
  .addEdge(START, "supervisor")
  .addEdge("supervisor", "researcher")
  .addEdge("researcher", "coder")
  .addEdge("coder", "reviewer")
  .addEdge("reviewer", "orchestrator")
  .addEdge("orchestrator", END);

export const multiAgentGraph = workflow.compile();

/**
 * Helper to invoke the multi-agent graph with user input
 */
export async function runAgent(input) {
  const result = await multiAgentGraph.invoke({ task: input });
  return result.finalResponse;
}

export default multiAgentGraph;
