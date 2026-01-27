
export const processDBRows = (dataBase:Map<string, string[]>, rowCount:number, collback: (row: Map<string, string[]>) => void):void => {
    try {  
        const counter = rowCount <= 0 ? 1 : rowCount; 
        const dbKeys = Array.from(dataBase.keys());
        const dbRowsLength = dataBase.get(dbKeys[0])?.length;
        const rows: Map<string, string[]>[] = [];
        if (!dbRowsLength) return
        for (let i = 0; i < dbRowsLength; i += counter) {
            const item = new Map;
            dataBase.forEach((value, key) => {
                const chank = value.slice(i, i + counter);
                item.set(key, chank)
            })
            rows.push(item)
        }
        rows.forEach((row)=>{
            collback(row);
        })
    } catch (error) {
        alert(error)
    }
}
