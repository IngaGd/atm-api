export const getBanknotesDescending = (myMap) => {
  const keys = myMap.keys();
  const filteredKeys = [...keys].filter((key) => typeof key === "number");
  const sortedKeys = filteredKeys.sort((a, b) => b - a);

  return sortedKeys;
};
