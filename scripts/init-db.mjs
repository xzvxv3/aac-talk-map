import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const secret = () => randomBytes(32).toString("hex");
try {
  writeFileSync(
    new URL("../.env", import.meta.url),
    `MYSQL_PASSWORD=${secret()}\nMYSQL_ROOT_PASSWORD=${secret()}\n`,
    { flag: "wx", mode: 0o600 },
  );
  console.log("로컬 MySQL 비밀번호를 .env에 생성했어요.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("기존 .env 파일을 유지합니다.");
}
