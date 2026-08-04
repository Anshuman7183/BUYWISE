import {
  askOllama
} from "../services/ollama";

export class ProductAdvisorAgent {

 async execute(
   query:string,
   products:any[]
 ) {

   const prompt = `
User wants:

${query}

Products:

${JSON.stringify(products)}

Act as a shopping expert.

Return:

1. Best Product

2. Why

3. Pros

4. Cons

5. Recommended For
`;

   return await askOllama(
     prompt
   );

 }

}