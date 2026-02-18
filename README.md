# EPAD - Agenda de Pagamentos (Acordos)

Sistema de gestao de acordos e agenda de pagamentos para home care.

## Arquitetura

- **Windows**: App nativo via Tauri v2 (MSI/EXE)
- **Chromebook**: PWA instalavel
- **Base compartilhada**: React + TypeScript + Vite
- **Persistencia**: IndexedDB via Dexie.js (offline-first)

## Estrutura do Projeto

```
epadd-payments-agenda/
├── apps/
│   ├── web/           # PWA (Vite + React)
│   └── desktop/       # Tauri v2 (consome o web)
├── packages/
│   └── shared/        # Types, validacao, utils
├── scripts/           # Scripts auxiliares
├── dist_installer/    # Instaladores gerados (MSI/EXE)
├── CHECKLIST.md       # Testes manuais
├── REPORT_01.md       # Relatorio estrutura inicial
├── REPORT_02.md       # Relatorio MVP
├── REPORT_03.md       # Relatorio builds
└── package.json       # Monorepo (npm workspaces)
```

---

## Pre-requisitos

### Para PWA (Web)
- Node.js 18+
- npm 9+

### Para Desktop (Tauri)
- Node.js 18+
- npm 9+
- Rust 1.70+ (https://www.rust-lang.org/tools/install)
- Windows: Visual Studio Build Tools com "Desktop development with C++"

---

## Instalacao

```bash
# Clone ou navegue ate o diretorio
cd C:\dev\epadd-payments-agenda

# Instale todas as dependencias
npm install
```

---

## Desenvolvimento

### PWA (Web)

```bash
# Inicia o servidor de desenvolvimento
npm run dev:web

# Acesse http://localhost:5173
```

### Desktop (Tauri)

```bash
# Inicia o Tauri em modo desenvolvimento
# (requer Rust instalado)
npm run dev:desktop
```

---

## Build de Producao

### 1. PWA (Chromebook)

```bash
# Gera o build em apps/web/dist
npm run build:web

# Preview do build (para testar localmente)
npm run preview:web
# Acesse http://localhost:4173
```

#### Hospedagem do PWA

O PWA pode ser hospedado em qualquer servidor estatico:

1. **Vercel** (recomendado):
   ```bash
   npx vercel apps/web/dist
   ```

2. **Netlify**:
   - Arraste a pasta `apps/web/dist` para o Netlify

3. **GitHub Pages**:
   - Configure o repositorio para servir da pasta `dist`

4. **Servidor local** (para testes):
   ```bash
   npx serve apps/web/dist
   ```

#### Instalacao no Chromebook

1. Acesse a URL do PWA hospedado no Chrome
2. Clique no icone de instalacao (canto direito da barra de endereco)
3. Ou: Menu > "Instalar EPAD Pagamentos..."
4. O app aparecera na gaveta de aplicativos do ChromeOS

---

### 2. Windows (Tauri)

```bash
# Gera o instalador MSI e EXE
npm run build:desktop

# Artefatos gerados em:
# apps/desktop/src-tauri/target/release/bundle/msi/
# apps/desktop/src-tauri/target/release/bundle/nsis/
```

#### Copiar instaladores para dist_installer

Apos o build, copie os instaladores para a pasta padrao:

```bash
# PowerShell
mkdir -Force dist_installer
Copy-Item "apps/desktop/src-tauri/target/release/bundle/msi/*.msi" dist_installer/
Copy-Item "apps/desktop/src-tauri/target/release/bundle/nsis/*.exe" dist_installer/
```

#### Instalacao no Windows

1. Execute o arquivo `.msi` (recomendado) ou `.exe`
2. Siga o assistente de instalacao
3. O app sera instalado em `C:\Program Files\EPAD Pagamentos`
4. Um atalho sera criado no Menu Iniciar

---

## Icones

### Gerar icones placeholder

```bash
# Gera icones simples para desenvolvimento
node scripts/generate-icons.js
```

### Gerar icones de producao

1. Abra `apps/web/public/generate-icons.html` no navegador
2. Baixe os icones gerados (192x192 e 512x512)
3. Substitua os arquivos em:
   - `apps/web/public/pwa-192x192.png`
   - `apps/web/public/pwa-512x512.png`
   - `apps/desktop/src-tauri/icons/`

Para icones profissionais, use ferramentas como:
- https://realfavicongenerator.net/
- https://www.pwabuilder.com/imageGenerator

---

## Schema de Dados

### Supplier (Fornecedor)
- id, name, cnpj?, category, contact_name?, contact_email?, contact_phone?, notes?

### Agreement (Acordo)
- id, supplier_id, title, description?, start_date, end_date?
- frequency: Monthly | Biweekly | Weekly | AdHoc
- due_rule: dia (1-31) ou string "15,30"
- expected_value?, cost_center?, payment_method?, sla_notes?, attachments?

### Payment (Pagamento)
- id, supplier_id, agreement_id?, competence (YYYY-MM), due_date, amount
- status: Planned | Approved | Paid | Overdue | Canceled
- paid_date?, proof_url?, owner?, tags?, notes?

---

## Regras de Negocio

1. **Unidade operacional**: Payment (agenda de pagamentos)
2. **Gerar pagamentos**: A partir de um Agreement para N meses
3. **Unicidade**: (agreement_id + due_date) nao pode duplicar
4. **Overdue automatico**: Se hoje > due_date e status nao e Paid/Canceled

---

## Stack Tecnica

| Componente | Tecnologia |
|------------|------------|
| Frontend | React 18 + TypeScript |
| Build | Vite 5 |
| UI | Tailwind CSS + Lucide Icons |
| Persistencia | IndexedDB (Dexie.js) |
| Datas | date-fns |
| Validacao | Zod |
| Desktop | Tauri v2 |
| PWA | vite-plugin-pwa (Workbox) |

---

## Testes

Consulte o arquivo `CHECKLIST.md` para a lista completa de testes manuais.

```bash
# Executar testes (quando implementado)
npm test
```

---

## Troubleshooting

### Erro: "Rust is not installed"

```bash
# Instale o Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Windows: baixe de https://www.rust-lang.org/tools/install
```

### Erro: "LINK : fatal error LNK1181"

Instale o Visual Studio Build Tools:
1. Baixe de https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Selecione "Desktop development with C++"
3. Reinicie o terminal

### PWA nao instala

1. Certifique-se de que esta acessando via HTTPS
2. Verifique se o manifest.json esta correto
3. Limpe o cache do navegador

### Dados nao persistem

O IndexedDB armazena dados no navegador. Se limpar os dados do site, os dados serao perdidos. Use a funcao de Backup para exportar seus dados.

---

## Licenca

Proprietario - EPAD
