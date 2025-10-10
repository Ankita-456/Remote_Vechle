const fs = require("fs").promises;
const path = require("path");
const ejs = require("ejs");
const htmlPdf = require("html-pdf");

exports.generatePdf = async (data) => {
    try {
        // Template path
        const templatePath = path.join(process.cwd(), "src/view/reportTemplate.ejs");
        console.log(" Final Template Path:", templatePath);

        await fs.access(templatePath);
        const templateString = await fs.readFile(templatePath, "utf-8");

        if (!templateString.trim()) throw new Error("Template file is empty!");

        const html = ejs.render(templateString, { data });

        const outputDir = path.join(process.cwd(), "src/uploads/customerPdfReport");
        await fs.mkdir(outputDir, { recursive: true });

        // PDF file path
        const pdfPath = path.join(outputDir, `Assessment_${data._id}.pdf`);

        // Create PDF
        await new Promise((resolve, reject) => {
            htmlPdf.create(html).toFile(pdfPath, (err, res) => {
                if (err) return reject(err);
                resolve(res);
            });
        });

        console.log(" PDF saved at:", pdfPath);
        return pdfPath;
    } catch (err) {
        console.error("PDF Generation Error:", err);
        throw err;
    }
};
