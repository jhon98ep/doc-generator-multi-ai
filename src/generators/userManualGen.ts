import * as ejs from 'ejs';
import * as fs from 'fs/promises';
import * as path from 'path';

export class UserManualGen {
    async generate(components: any[], outputDir: string) {
        // Agrupar por tipo de componente
        const reactComponents = components.filter(c => c.type === 'react');
        const angularComponents = components.filter(c => c.type === 'angular');
        const ionicComponents = components.filter(c => c.type === 'ionic');

        const template = await fs.readFile(
            path.join(__dirname, '../templates/user/index.html'),
            'utf-8'
        );

        const html = ejs.render(template, {
            reactComponents,
            angularComponents,
            ionicComponents,
            hasComponents: components.length > 0
        });

        const outputPath = path.join(outputDir, 'user-manual', 'index.html');
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        await fs.writeFile(outputPath, html);

        return outputPath;
    }
}