import { useState, useEffect } from "react";

export default function useDarkMode() {

  const [darkMode, setDarkMode] = useState(() => {

    const savedTheme = localStorage.getItem("theme");

    return savedTheme
      ? savedTheme === "dark"
      : true;

  });

  useEffect(() => {

    localStorage.setItem(
      "theme",
      darkMode ? "dark" : "light"
    );

  }, [darkMode]);

  return {
    darkMode,
    setDarkMode,
  };

}