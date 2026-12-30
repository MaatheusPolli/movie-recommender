const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Nomes de filmes e usuários vêm do banco: nunca entram no HTML sem escape
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

export class View {
    constructor() {
        this.loadTemplate = this.loadTemplate.bind(this);
    }

    async loadTemplate(templatePath) {
        const response = await fetch(templatePath);
        return await response.text();
    }

    replaceTemplate(template, data) {
        // Passagem única: um valor com "{{...}}" ou "$" não é reinterpretado
        return template.replace(/{{(\w+)}}/g, (marker, key) =>
            Object.hasOwn(data, key) ? escapeHtml(data[key]) : marker
        );
    }
}
