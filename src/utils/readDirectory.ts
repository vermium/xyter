import fs from "fs/promises";
import path from "path";
import logger from "./logger";

export default async (filePath: string) => {
  const directoryPath = path.join(process.cwd(), "dist", filePath);

  try {
    const result = await fs.readdir(directoryPath);
    logger.debug({ directoryPath, result }, `Checked directory ${filePath}`);
    return result;
  } catch (error) {
    const errorMessage = `Error checking directory ${filePath}: ${error}`;
    logger.error({ err: error, directoryPath }, errorMessage);
    throw new Error(errorMessage, { cause: error });
  }
};
