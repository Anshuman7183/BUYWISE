import {
  askOllama
} from "../services/ollama";

export class ComparisonAgent {

 async execute(
   productA:any,
   productB:any
 ) {

   const prompt = `
Compare these products.

Product A:
${JSON.stringify(productA)}

Product B:
${JSON.stringify(productB)}

Return:

Winner:
Reason:
`;

   return await askOllama(
     prompt
   );
 }

}