
export const getRowCount = (columnList: string[], index: number): number => {
    if(!columnList.length) return 0;
    const count = columnList.filter((item)=> item === columnList[index]).length;
    return count
}
