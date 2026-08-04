export function calculateScore(

product:any

){

const rating=
Number(product.rating)||4;

const sentiment=
Number(product.sentimentScore)||80;

const reviews=
Number(product.reviewCount)||0;

const aiScore=
Number(product.aiScore)||0;

const price=
Number(product.price)||50000;

return (

rating*20+

sentiment+

reviews/100+

aiScore-

price/20000

);

}