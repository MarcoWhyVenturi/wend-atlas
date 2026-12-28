// Export the authored dialogue graph without requiring an articy:draft runtime.
// The neutral JSON is suitable for inspection, localization, and future importer
// adapters; it is not a proprietary .articy project.
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
const source=readFileSync('src/narrative-data.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {narrativeConversations,narrativeSpeakers}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const graph={format:'wend-dialogue-graph',version:1,locales:['en','uk','ru'],provenance:'Interpretive fictional editorial guide voices; not historical transcripts. The graph preserves verified world facts.',speakers:narrativeSpeakers,conversations:narrativeConversations};
writeFileSync('public/flow/graph.json',JSON.stringify(graph,null,2)+'\n');
console.log('Exported',graph.conversations.length,'dialogue graphs,',graph.conversations.reduce((n,c)=>n+c.nodes.length,0),'nodes.');
