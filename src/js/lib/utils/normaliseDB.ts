type Row = {
  [key: string]: string
}

export const normaliseDB = (dataBase:Row[]):Map<string, string[]> => {
  const normDB = new Map();
  dataBase.forEach((row) => {
    Object.keys(row).forEach((key)=> {
      const value = row[key];
      if (!normDB.has(key)) {
        const data:string[] = [];
        data.push(value)
        normDB.set(key, data);
      } else {
        if (value) {
          const data:string[] = normDB.get(key);
          data.push(value)
          normDB.set(key, data)
        }
      }
    })
  })
  return normDB
}
