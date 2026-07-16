import CSInterface from "@/js/lib/cep/csinterface";

/**
 * Promise-обёртка над CSInterface.evalScript.
 *
 * Раньше evalScript использовался в fire-and-forget режиме (callback без ожидания),
 * что порождало race conditions: при тираже в 100 строк делалось 200+ round-trips
 * UI→Illustrator→UI без сериализации (drawData → savePdf на каждую строку).
 *
 * Теперь каждый выз возвращает Promise, который резолвится результатом из ExtendScript,
 * что позволяет вызывать ExtendScript последовательно (await) и устраняет race conditions.
 *
 * @param csInterface экземпляр CSInterface (берётся из store)
 * @param script строка скрипта для выполнения в ExtendScript
 * @returns Promise<string> — результат выполнения (строка, возвращённая из ExtendScript)
 */
export const evalScriptAsync = (
    csInterface: CSInterface,
    script: string
): Promise<string> => {
    return new Promise((resolve, reject) => {
        try {
            csInterface.evalScript(script, (result: string) => {
                // ExtendScript возвращает ошибки как строки вида "Error: ..." или "JSX Error: ..."
                if (
                    typeof result === "string" &&
                    (result.indexOf("EvalScript error") === 0 ||
                        result.indexOf("Error:") === 0 ||
                        result.indexOf("JSX Error:") === 0)
                ) {
                    reject(new Error(result));
                } else {
                    resolve(result);
                }
            });
        } catch (e) {
            reject(e as Error);
        }
    });
};
