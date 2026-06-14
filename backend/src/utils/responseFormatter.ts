export function formatProducts(

products:any[]

){

return products.map(

product=>({

id:product.id,

name:product.name,

price:product.price,

rating:product.rating,

image:product.image,

source:product.source,

buyUrl:product.buyUrl,

reviewSummary:product.reviewSummary,

aiRecommendation:product.aiRecommendation

})

);

}