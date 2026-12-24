import { supabase }
from "./supabase";

export async function savePreferences(

  userId: string,

  brand?: string,

  category?: string,

  budget?: number,

  query?: string

) {

  const {

    data: existing

  } = await supabase

    .from(
      "user_preferences"
    )

    .select("*")

    .eq(
      "user_id",
      userId
    )

    .single();


  const previousQueries =

    existing?.past_queries || [];


  await supabase

    .from(
      "user_preferences"
    )

    .upsert({

      user_id:
        userId,

      preferred_brand:
        brand || existing?.preferred_brand,

      category:
        category || existing?.category,

      budget:
        budget || existing?.budget,

      past_queries: [

        ...previousQueries,

        query

      ]

    });

}


export async function getPreferences(
  userId: string
) {

  const {

    data

  } = await supabase

    .from(
      "user_preferences"
    )

    .select("*")

    .eq(
      "user_id",
      userId
    )

    .single();

  return data;

}