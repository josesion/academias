import { tryCatchDatos } from "../utils/tryCatchBD";
import { ejecutarPingMysql } from "../hooks/pingMysql.hook";
import { TipadoData } from "../tipados/tipado.data";

const pingMysql = tryCatchDatos(async (): Promise<TipadoData<void>> => {
    await ejecutarPingMysql();

    return {
        error: false,
        message: "Ping de MySQL correcto",
        code: "MYSQL_PING_OK",
    };
});

export const method = {
    pingMysql,
};