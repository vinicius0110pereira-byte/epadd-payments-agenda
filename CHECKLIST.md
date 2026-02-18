# CHECKLIST - Testes Manuais v0.1

Este checklist deve ser executado antes de cada release para garantir a qualidade do sistema.

---

## 1. FORNECEDORES (Suppliers)

- [ ] **1.1** Criar novo fornecedor com todos os campos preenchidos
- [ ] **1.2** Criar fornecedor apenas com campos obrigatórios (Nome, Categoria)
- [ ] **1.3** Editar fornecedor existente
- [ ] **1.4** Excluir fornecedor (deve pedir confirmação)
- [ ] **1.5** Buscar fornecedor por nome
- [ ] **1.6** Buscar fornecedor por CNPJ

---

## 2. ACORDOS (Agreements)

- [ ] **2.1** Criar acordo MENSAL (dia fixo, ex: dia 10)
- [ ] **2.2** Criar acordo QUINZENAL (regra "1,15" ou "15,30")
- [ ] **2.3** Criar acordo SEMANAL
- [ ] **2.4** Criar acordo AVULSO (AD_HOC)
- [ ] **2.5** Editar acordo existente
- [ ] **2.6** Excluir acordo

---

## 3. GERAÇÃO DE PAGAMENTOS

- [ ] **3.1** Gerar pagamentos para 1 mês (acordo MENSAL)
- [ ] **3.2** Gerar pagamentos para 6 meses (acordo MENSAL) - deve criar 6 pagamentos
- [ ] **3.3** Gerar pagamentos para 3 meses (acordo QUINZENAL) - deve criar 6 pagamentos
- [ ] **3.4** Gerar pagamentos para 1 mês (acordo SEMANAL) - deve criar ~4 pagamentos
- [ ] **3.5** **DUPLICIDADE**: Tentar gerar pagamentos já existentes - deve mostrar "ignorados"
- [ ] **3.6** Verificar que pagamentos gerados aparecem em `/payments`

---

## 4. PAGAMENTOS (Payments)

- [ ] **4.1** Criar pagamento manual (sem acordo)
- [ ] **4.2** Editar pagamento existente
- [ ] **4.3** Aprovar pagamento (PLANNED → APPROVED)
- [ ] **4.4** Pagar pagamento (APPROVED → PAID) - deve registrar data de pagamento
- [ ] **4.5** Pagar pagamento vencido (OVERDUE → PAID)
- [ ] **4.6** Cancelar pagamento
- [ ] **4.7** Duplicar pagamento
- [ ] **4.8** Excluir pagamento (deve pedir confirmação)

---

## 5. FILTROS E NAVEGAÇÃO

- [ ] **5.1** Filtrar por fornecedor
- [ ] **5.2** Filtrar por status (PLANNED, APPROVED, PAID, OVERDUE, CANCELED)
- [ ] **5.3** Filtrar por período de vencimento (de/até)
- [ ] **5.4** Navegar entre meses (setas < >)
- [ ] **5.5** Verificar totalizadores no rodapé da tabela

---

## 6. DASHBOARD

- [ ] **6.1** Verificar card "Próximos 7 dias"
- [ ] **6.2** Verificar card "Próximos 30 dias"
- [ ] **6.3** Verificar card "Vencidos" (se houver)
- [ ] **6.4** Verificar card "Total do Mês"
- [ ] **6.5** Verificar lista de próximos vencimentos
- [ ] **6.6** Verificar resumo por status

---

## 7. OVERDUE AUTOMÁTICO

- [ ] **7.1** Criar pagamento com vencimento no passado e status PLANNED
- [ ] **7.2** Recarregar a página
- [ ] **7.3** Verificar se status mudou para OVERDUE automaticamente

---

## 8. EXPORT / IMPORT

### Export
- [ ] **8.1** Exportar JSON - arquivo deve baixar
- [ ] **8.2** Exportar CSV - arquivo deve baixar
- [ ] **8.3** Verificar conteúdo do JSON (suppliers, agreements, payments)
- [ ] **8.4** Verificar conteúdo do CSV (abrir no Excel)

### Import
- [ ] **8.5** Importar JSON no modo MESCLAR - dados devem se combinar
- [ ] **8.6** Importar JSON no modo SUBSTITUIR - dados antigos devem ser apagados
- [ ] **8.7** Tentar importar arquivo inválido - deve mostrar erro

---

## 9. PERSISTÊNCIA

- [ ] **9.1** Criar dados, fechar o navegador, reabrir - dados devem persistir
- [ ] **9.2** (Desktop) Criar dados, fechar o app, reabrir - dados devem persistir
- [ ] **9.3** Limpar cache do navegador - dados devem ser perdidos (comportamento esperado)

---

## 10. OFFLINE (PWA)

- [ ] **10.1** Acessar a aplicação web e instalar como PWA
- [ ] **10.2** Desconectar da internet (modo avião ou desabilitar rede)
- [ ] **10.3** Abrir o PWA - deve funcionar normalmente
- [ ] **10.4** Criar/editar dados offline
- [ ] **10.5** Verificar que dados persistem ao reconectar

---

## 11. RESPONSIVIDADE

- [ ] **11.1** Testar no desktop (1920x1080)
- [ ] **11.2** Testar em tablet (768px)
- [ ] **11.3** Testar em mobile (375px)
- [ ] **11.4** Menu lateral deve colapsar em telas pequenas

---

## 12. DESKTOP (TAURI)

- [ ] **12.1** Iniciar aplicativo Tauri (`npm run dev:desktop`)
- [ ] **12.2** Testar export JSON - deve abrir dialog nativo de "Salvar como"
- [ ] **12.3** Testar export CSV - deve abrir dialog nativo
- [ ] **12.4** Testar import - deve abrir dialog nativo de "Abrir"
- [ ] **12.5** Verificar título da janela
- [ ] **12.6** Testar redimensionamento da janela

---

## 13. BUILD DE PRODUÇÃO

### Web/PWA
- [ ] **13.1** Executar `npm run build:web`
- [ ] **13.2** Executar `npm run preview:web`
- [ ] **13.3** Testar PWA no preview

### Desktop
- [ ] **13.4** Executar `npm run build:desktop`
- [ ] **13.5** Verificar se MSI foi gerado
- [ ] **13.6** Instalar MSI em máquina limpa
- [ ] **13.7** Testar aplicativo instalado

---

## Resumo de Testes

| Categoria | Total | Aprovados | Reprovados |
|-----------|-------|-----------|------------|
| Fornecedores | 6 | | |
| Acordos | 6 | | |
| Geração Pagamentos | 6 | | |
| Pagamentos | 8 | | |
| Filtros/Navegação | 5 | | |
| Dashboard | 6 | | |
| Overdue | 3 | | |
| Export/Import | 7 | | |
| Persistência | 3 | | |
| Offline | 5 | | |
| Responsividade | 4 | | |
| Desktop Tauri | 6 | | |
| Build Produção | 7 | | |
| **TOTAL** | **72** | | |

---

## Notas do Teste

**Data:** ___/___/______

**Testador:** _________________________

**Versão:** 0.1.0

**Ambiente:**
- [ ] Windows
- [ ] Chromebook
- [ ] Navegador: _____________

**Observações:**

```
(escrever observações aqui)
```
