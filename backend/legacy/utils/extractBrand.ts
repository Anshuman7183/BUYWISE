export function extractBrand(
  query: string
) {

  const brands = [

    "lenovo",

    "hp",

    "asus",

    "acer",

    "dell",

    "apple",

    "samsung",

    "oneplus"

  ];

  const lower =
    query.toLowerCase();

  for (

    const brand of brands

  ) {

    if (

      lower.includes(
        brand
      )

    ) {

      return brand;

    }

  }

  return undefined;

}