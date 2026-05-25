import { glob } from 'glob';
import path from 'path';
import fs from 'fs/promises';

export interface FileInfo {
    path: string;
    relativePath: string;
    content: string;
    extension: string;
    language: 'javascript' | 'typescript' | 'unknown';
}

export class Scanner {
    async scan(directory: string): Promise<FileInfo[]> {
    const baseDir = path.resolve(directory);
    const fileInfos: FileInfo[] = [];
    
    // Función recursiva para leer directorios
    const readDir = async (dir: string) => {
        const items = await fs.readdir(dir, { withFileTypes: true });
        
        for (const item of items) {
            const fullPath = path.join(dir, item.name);
            const relativePath = path.relative(baseDir, fullPath);
            
            // Ignorar carpetas no deseadas
            const ignoreDirs = ['node_modules', 'dist', 'build', 'out', '.next', '.nuxt', 'coverage', '.git'];
            if (item.isDirectory()) {
                if (!ignoreDirs.includes(item.name)) {
                    await readDir(fullPath);
                }
                continue;
            }
            
            // Verificar extensión
            const ext = path.extname(item.name).slice(1).toLowerCase();
            if (['js', 'jsx', 'ts', 'tsx'].includes(ext)) {
                try {
                    const content = await fs.readFile(fullPath, 'utf-8');
                    let language: FileInfo['language'] = 'unknown';
                    if (['js', 'jsx'].includes(ext)) language = 'javascript';
                    if (['ts', 'tsx'].includes(ext)) language = 'typescript';
                    
                    fileInfos.push({
                        path: fullPath,
                        relativePath,
                        content,
                        extension: ext,
                        language
                    });
                } catch (error) {
                    console.warn(`Error leyendo ${relativePath}:`, error);
                }
            }
        }
    };
    
    await readDir(baseDir);
    console.log(`📁 Escaneados ${fileInfos.length} archivos`);
    return fileInfos;
}
}