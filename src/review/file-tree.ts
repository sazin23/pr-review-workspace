/** The changed files as folders, in the order the file list shows them. */
import type { ChangedFile } from "./types";

/** A folder in the file list. One that only holds another folder is joined to it: "src/components". */
export interface Folder {
  name: string;
  path: string;
  folders: Folder[];
  files: ChangedFile[];
}

export function toTree(files: ChangedFile[]): Folder {
  const root: Folder = { name: "", path: "", folders: [], files: [] };
  for (const file of files) {
    let at = root;
    for (const name of file.dir.split("/").filter(Boolean)) {
      let next = at.folders.find((f) => f.name === name);
      if (!next) {
        next = { name, path: at.path ? `${at.path}/${name}` : name, folders: [], files: [] };
        at.folders.push(next);
      }
      at = next;
    }
    at.files.push(file);
  }
  root.folders = root.folders.map(joined);
  return root;
}

function joined(folder: Folder): Folder {
  const [only] = folder.folders;
  if (only && folder.folders.length === 1 && folder.files.length === 0) {
    return joined({ ...only, name: `${folder.name}/${only.name}` });
  }
  return { ...folder, folders: folder.folders.map(joined) };
}

const flat = (folder: Folder): ChangedFile[] => [...folder.folders.flatMap(flat), ...folder.files];

/** Files as the list draws them, folders first, so the keys and "next file" go the way the eye does. */
export const inTreeOrder = (files: ChangedFile[]) => flat(toTree(files));
