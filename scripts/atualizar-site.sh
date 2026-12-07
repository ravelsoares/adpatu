#!/bin/bash
# Atualiza o adpatu.com.br a partir do GitHub, para rodar no cron da hospedagem.
#
# Por que existe: o deploy automático da hospedagem clona o repositório inteiro
# (com todo o histórico, ~600 MB) e estoura a cota de disco. Aqui baixamos só a
# última versão (--depth=1) e só o que mudou, e jogamos fora o que sobra.
#
# Cron na Hostinger (a cada 5 minutos), sem precisar enviar arquivo:
#   */5 * * * * curl -fsSL https://raw.githubusercontent.com/ravelsoares/adpatu/main/scripts/atualizar-site.sh | bash

REPO="https://github.com/ravelsoares/adpatu.git"
BRANCH="main"

# Pasta pública do site. Se a hospedagem usar outra, troque aqui.
if [ -n "$SITE" ]; then :
elif [ -d "$HOME/domains/adpatu.com.br/public_html" ]; then SITE="$HOME/domains/adpatu.com.br/public_html"
else SITE="$HOME/public_html"; fi

# log e trava ficam na pasta principal da conta (a mesma do DO_NOT_UPLOAD_HERE)
LOG="$HOME/atualizar-site.log"
TRAVA="$HOME/.atualizar-site.trava"
log() { echo "$(date '+%d/%m/%Y %H:%M:%S') $*" >> "$LOG"; }

# não deixa duas execuções ao mesmo tempo
if command -v flock >/dev/null 2>&1; then
  exec 9>"$TRAVA"
  flock -n 9 || exit 0
fi

cd "$SITE" || { log "pasta do site não encontrada: $SITE"; exit 1; }

if [ ! -d .git ]; then
  git init -q && git remote add origin "$REPO" || { log "não consegui iniciar o git em $SITE"; exit 1; }
  log "git iniciado em $SITE"
fi

git fetch -q --depth=1 origin "$BRANCH" 2>>"$LOG" || { log "falhou ao buscar no GitHub"; exit 1; }
NOVO=$(git rev-parse FETCH_HEAD)
ATUAL=$(git rev-parse -q --verify HEAD 2>/dev/null)
[ "$NOVO" = "$ATUAL" ] && exit 0

# Troca os arquivos do site pela versão nova. Não apaga arquivos que só existem
# no servidor (uploads, configurações da hospedagem etc.).
git reset -q --hard FETCH_HEAD 2>>"$LOG" || { log "falhou ao aplicar $NOVO (disco cheio?)"; exit 1; }

# Mantém só a última versão para não encher o disco
git reflog expire --expire=now --all
git gc -q --prune=now 2>/dev/null

# limita o log
tail -n 200 "$LOG" > "$LOG.tmp" 2>/dev/null && mv "$LOG.tmp" "$LOG"
log "atualizado para $(git log -1 --format='%h %s')"
