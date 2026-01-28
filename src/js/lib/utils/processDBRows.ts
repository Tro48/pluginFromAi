type TRow = {[key:string]: string[]}
export const processDBRows = (dataBase:Map<string, string[]>, rowCount:number, collback: (row: TRow[]) => void):void => {
    try {  
        const counter = rowCount <= 0 ? 1 : rowCount; 
        const dbKeys = Array.from(dataBase.keys());
        const dbRowsLength = dataBase.get(dbKeys[0])?.length;
        const rows: TRow[][] = [];
        if (!dbRowsLength) return
        for (let i = 0; i < dbRowsLength; i += counter) {
            const item: TRow[] = [];
            dataBase.forEach((value, key) => {
                const chank = value.slice(i, i + counter);
                item.push({[key]: chank})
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
