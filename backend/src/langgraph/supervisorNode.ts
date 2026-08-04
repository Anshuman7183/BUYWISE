import type {
  ProductStateType
}
from "../types/ProductState";

import {
  SupervisorAgent
}
from "../agents/SupervisorAgent";

const supervisorAgent =
  new SupervisorAgent();

export async function supervisorNode(
  state: ProductStateType
) {

  console.log(
    "Supervisor Node Running..."
  );

  const route =
    await supervisorAgent.execute(
      state.query
    );
  console.log("Route =", route);
  return {

    route

  };

}