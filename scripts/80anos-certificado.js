/* ===== Certificado da EBOCAMP · 80 anos AD Patu (PDF gerado no navegador com jsPDF) =====
   A arte (images/80anos/certificado-ebocamp.jpg) já traz todo o texto; aqui só entra o nome,
   centralizado sobre a linha "__________" do certificado. */
var JSPDF_URL_80 = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
var FUNDO_CERT_80 = '/images/80anos/certificado-ebocamp.jpg?v=1';

// Posição do nome na arte (A4 deitado, em mm): a linha fica a 41,7% da altura
var CERT_NOME_80 = { y: 85.6, larguraMax: 200, tamMax: 24, tamMin: 13, cor: [101, 39, 16] };

function carregarScript80(src) {
    return new Promise(function (ok, falha) {
        if (window.jspdf) return ok();
        var s = document.createElement('script');
        s.src = src;
        s.onload = ok;
        s.onerror = function () { falha(new Error('Falha ao carregar ' + src)); };
        document.head.appendChild(s);
    });
}

// Baixa a imagem como dataURL sem recomprimir (o JPEG vai direto para o PDF)
function carregarImagem80(src) {
    return fetch(src).then(function (r) {
        if (!r.ok) throw new Error('Falha ao carregar ' + src);
        return r.blob();
    }).then(function (blob) {
        return new Promise(function (ok, falha) {
            var leitor = new FileReader();
            leitor.onload = function () { ok(leitor.result); };
            leitor.onerror = function () { falha(new Error('Falha ao ler ' + src)); };
            leitor.readAsDataURL(blob);
        });
    });
}

function gerarCertificado80(nome) {
    nome = String(nome || '').trim().replace(/\s+/g, ' ');
    return Promise.all([carregarScript80(JSPDF_URL_80), carregarImagem80(FUNDO_CERT_80)]).then(function (r) {
        var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        var W = 297, H = 210, cx = W / 2;
        var n = CERT_NOME_80;

        doc.addImage(r[1], 'JPEG', 0, 0, W, H);

        // Nome em maiúsculas, reduzindo a fonte se for muito longo
        var texto = nome.toLocaleUpperCase('pt-BR');
        var tam = n.tamMax;
        doc.setFont('times', 'bold');
        doc.setTextColor.apply(doc, n.cor);
        doc.setFontSize(tam);
        while (doc.getTextWidth(texto) > n.larguraMax && tam > n.tamMin) doc.setFontSize(--tam);
        doc.text(texto, cx, n.y, { align: 'center' });

        doc.setProperties({ title: 'Certificado EBOCAMP 2026 · ' + nome, author: 'Assembleia de Deus · Patu-RN' });
        var arquivo = 'certificado-ebocamp-2026-' + nome.toLowerCase()
            .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf';
        doc.save(arquivo);
    });
}
