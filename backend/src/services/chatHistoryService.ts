import { supabase }
from "./supabase";

export async function getMessages(
  threadId: string
) {

  const {
    data
  } = await supabase

    .from(
      "chat_history"
    )

    .select("*")

    .eq(
      "thread_id",
      threadId
    )

    .order(
      "created_at",
      {
        ascending: true
      }
    );

  return data || [];

}

export async function saveMessage(

  threadId: string,

  role: string,

  content: string

) {

  const { error } =
    await supabase
      .from("chat_history")
      .insert([

        {

          thread_id:
            threadId,

          role,

          content

        }

      ]);

  if (error) {

    console.error(
      "Save Message Error:",
      error
    );

  }

}



export async function getHistory(

  threadId: string

) {

  const {

    data,

    error

  } =
    await supabase
      .from("chat_history")
      .select("*")
      .eq(

        "thread_id",

        threadId

      )
      .order(

        "created_at",

        {

          ascending: true

        }

      );

  if (error) {

    console.error(

      "Get History Error:",

      error

    );

    return [];

  }

  return data;

}



export async function deleteThread(

  threadId: string

) {

  const { error } =
    await supabase
      .from("chat_history")
      .delete()
      .eq(

        "thread_id",

        threadId

      );

  if (error) {

    console.error(

      "Delete Thread Error:",

      error

    );

  }

}