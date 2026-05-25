import puppeteer from 'puppeteer';
import * as path from 'path';

export class PDFExporter {
    async exportToPDF(htmlPath: string, outputPath: string): Promise<void> {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();

        await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0' });
        await page.pdf({
            path: outputPath,
            format: 'A4',
            printBackground: true,
            margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
        });

        await browser.close();
    }
}