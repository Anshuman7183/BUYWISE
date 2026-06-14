import { supabase }
from "./supabase";

export async function saveQuery(
  query: string
) {

  try {

    await supabase
      .from("search_history")
      .insert([
        {
          query
        }
      ]);

  } catch (error) {

    console.error(
      "Error saving query:",
      error
    );

  }

}

export async function getSearchHistory() {

  try {

    const { data, error } =
      await supabase
        .from("search_history")
        .select("*")
        .order(
          "created_at",
          {
            ascending: false
          }
        );

    if (error) {

      throw error;

    }

    return data;

  } catch (error) {

    console.error(
      "Error fetching history:",
      error
    );

    return [];
  }

}