export function buildRecommendationPrompt(

    context: string,

    preferences: any,

    history: any[],

    products: any[]

){

return `

You are an expert shopping assistant.

Knowledge:

${context}

Preferences:

${JSON.stringify(preferences)}

History:

${JSON.stringify(history)}

Products:

${JSON.stringify(products)}

Tasks:

1. Pick best product.
2. Explain why.
3. Mention value and performance.

`;

}