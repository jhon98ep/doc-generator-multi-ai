import * as parser from '@babel/parser';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

export interface FunctionInfo {
    name: string;
    params: string[];
    returns: string | null;
    startLine: number;
    endLine: number;
    comments: string[];
    body: string;
    isExported: boolean;
    isAsync: boolean;
    file? : string;
}

export interface ComponentInfo {
    name: string;
    type: 'react' | 'angular' | 'ionic' | 'web-component';
    props: string[];
    hooks: string[];
    template: string;
    filePath: string;
}

export class JSParser {
    parse(content: string, filePath: string) {
        const ast = parser.parse(content, {
            sourceType: 'module',
            plugins: ['jsx', 'typescript', 'decorators-legacy']
        });

        const functions: FunctionInfo[] = [];
        const components: ComponentInfo[] = [];

        traverse(ast, {
            FunctionDeclaration: (path) => {
                const node = path.node;
                const name = node.id?.name || 'anonymous';

                // Extraer comentarios
                const comments: string[] = [];
                if (node.leadingComments) {
                    node.leadingComments.forEach((c: any) => {
                        comments.push(c.value.trim());
                    });
                }

                // Extraer parámetros
                const params: string[] = [];
                node.params.forEach((p: any) => {
                    if (t.isIdentifier(p)) {
                        params.push(p.name);
                    } else if (t.isAssignmentPattern(p)) {
                        // p.left puede ser Identifier u otro Pattern
                        if (t.isIdentifier(p.left)) {
                            params.push(`${p.left.name} = ?`);
                        } else {
                            params.push('param = ?');
                        }
                    } else if (t.isRestElement(p)) {
                        params.push(`...${t.isIdentifier(p.argument) ? p.argument.name : 'param'}`);
                    } else {
                        params.push('param');
                    }
                });

                // Obtener snippet
                let body = '';
                if (node.loc) {
                    const lines = content.split('\n');
                    const start = Math.max(0, node.loc.start.line - 1);
                    const end = Math.min(lines.length, node.loc.end.line);
                    body = lines.slice(start, end).join('\n');
                }

                // Verificar si está exportado
                let isExported = false;
                let parent = path.parentPath;
                while (parent) {
                    if (t.isExportNamedDeclaration(parent.node) ||
                        t.isExportDefaultDeclaration(parent.node)) {
                        isExported = true;
                        break;
                    }
                    parent = parent.parentPath;
                }

                // Inferir tipo de retorno simple
                let returnType: string | null = null;
                if (node.body && node.body.body) {
                    for (const stmt of node.body.body) {
                        if (t.isReturnStatement(stmt) && stmt.argument) {
                            if (t.isStringLiteral(stmt.argument)) returnType = 'string';
                            else if (t.isNumericLiteral(stmt.argument)) returnType = 'number';
                            else if (t.isBooleanLiteral(stmt.argument)) returnType = 'boolean';
                            else if (t.isArrayExpression(stmt.argument)) returnType = 'array';
                            else if (t.isObjectExpression(stmt.argument)) returnType = 'object';
                            else returnType = 'any';
                            break;
                        }
                    }
                }

                functions.push({
                    name,
                    params,
                    returns: returnType,
                    startLine: node.loc?.start.line || 0,
                    endLine: node.loc?.end.line || 0,
                    comments,
                    body,
                    isExported,
                    isAsync: node.async || false
                });

                // Detectar componente React
                let hasJSX = false;
                if (node.body && node.body.body) {
                    for (const stmt of node.body.body) {
                        if (t.isReturnStatement(stmt) && stmt.argument) {
                            if (t.isJSXElement(stmt.argument) || t.isJSXFragment(stmt.argument)) {
                                hasJSX = true;
                                break;
                            }
                        }
                    }
                }

                if (hasJSX && node.id) {
                    components.push({
                        name: node.id.name,
                        type: 'react',
                        props: [],
                        hooks: [],
                        template: body,
                        filePath
                    });
                }
            },

            VariableDeclarator: (path) => {
                const node = path.node;
                if (t.isIdentifier(node.id) && node.init) {
                    // Detectar arrow functions
                    if (t.isArrowFunctionExpression(node.init) || t.isFunctionExpression(node.init)) {
                        const funcNode = node.init;
                        const name = node.id.name;

                        // Extraer comentarios
                        const comments: string[] = [];
                        if (node.leadingComments) {
                            node.leadingComments.forEach((c: any) => {
                                comments.push(c.value.trim());
                            });
                        }

                        // Extraer parámetros
                        const params: string[] = [];
                        funcNode.params.forEach((p: any) => {
                            if (t.isIdentifier(p)) {
                                params.push(p.name);
                            } else {
                                params.push('param');
                            }
                        });

                        // Obtener snippet
                        let body = '';
                        if (funcNode.loc) {
                            const lines = content.split('\n');
                            const start = Math.max(0, funcNode.loc.start.line - 1);
                            const end = Math.min(lines.length, funcNode.loc.end.line);
                            body = lines.slice(start, end).join('\n');
                        }

                        // Inferir tipo de retorno
                        let returnType: string | null = null;
                        if (funcNode.body) {
                            if (t.isBlockStatement(funcNode.body)) {
                                for (const stmt of funcNode.body.body) {
                                    if (t.isReturnStatement(stmt) && stmt.argument) {
                                        if (t.isStringLiteral(stmt.argument)) returnType = 'string';
                                        else if (t.isNumericLiteral(stmt.argument)) returnType = 'number';
                                        else returnType = 'any';
                                        break;
                                    }
                                }
                            } else {
                                // Arrow function con retorno implícito
                                if (t.isStringLiteral(funcNode.body)) returnType = 'string';
                                else if (t.isNumericLiteral(funcNode.body)) returnType = 'number';
                                else returnType = 'any';
                            }
                        }

                        functions.push({
                            name,
                            params,
                            returns: returnType,
                            startLine: funcNode.loc?.start.line || 0,
                            endLine: funcNode.loc?.end.line || 0,
                            comments,
                            body,
                            isExported: false,
                            isAsync: funcNode.async || false
                        });

                        // Detectar componente React
                        let hasJSX = false;
                        if (t.isBlockStatement(funcNode.body)) {
                            for (const stmt of funcNode.body.body) {
                                if (t.isReturnStatement(stmt) && stmt.argument) {
                                    if (t.isJSXElement(stmt.argument) || t.isJSXFragment(stmt.argument)) {
                                        hasJSX = true;
                                        break;
                                    }
                                }
                            }
                        } else if (t.isJSXElement(funcNode.body) || t.isJSXFragment(funcNode.body)) {
                            hasJSX = true;
                        }

                        if (hasJSX) {
                            components.push({
                                name,
                                type: 'react',
                                props: [],
                                hooks: [],
                                template: body,
                                filePath
                            });
                        }
                    }
                }
            },

            ClassDeclaration: (path) => {
                const node = path.node;
                if (node.id && node.superClass) {
                    // Verificar si extiende React.Component
                    let isReactComponent = false;
                    if (t.isIdentifier(node.superClass) && node.superClass.name === 'Component') {
                        isReactComponent = true;
                    }
                    if (t.isMemberExpression(node.superClass) &&
                        t.isIdentifier(node.superClass.object) &&
                        node.superClass.object.name === 'React' &&
                        t.isIdentifier(node.superClass.property) &&
                        node.superClass.property.name === 'Component') {
                        isReactComponent = true;
                    }

                    if (isReactComponent && node.id) {
                        let body = '';
                        if (node.loc) {
                            const lines = content.split('\n');
                            const start = Math.max(0, node.loc.start.line - 1);
                            const end = Math.min(lines.length, node.loc.end.line);
                            body = lines.slice(start, end).join('\n');
                        }

                        components.push({
                            name: node.id.name,
                            type: 'react',
                            props: [],
                            hooks: [],
                            template: body,
                            filePath
                        });
                    }
                }
            }
        });

        return { functions, components };
    }
}