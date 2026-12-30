import pool from "../bd";

export const ejecutarPingMysql = async (): Promise<void> => {
    await pool.query("SELECT 1");
};