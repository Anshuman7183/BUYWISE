import { Product }
from "./Product";

export interface ProductStateType {

  query: string;

  userId?: string;

  route?: string;

  messages: any[];

  amazonProducts: any[];

  flipkartProducts: any[];

  reviewedProducts: any[];

  rankedProducts: any[];

  finalProducts: any[];

  comparisonResult?: string;

  adviceResult?: string;

  explanation?: string;

}