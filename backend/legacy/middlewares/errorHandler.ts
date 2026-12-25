export function handleError(

error:any

){

console.error(

error

);

return{

success:false,

message:

"Something went wrong"

};

}