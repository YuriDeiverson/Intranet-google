# Plano de Arquitetura: JRCA Hub (TypeScript + FastAPI + PostgreSQL + Redis)

## 1. Visão Geral da Arquitetura
Esta proposta arquitetural transforma o protótipo atual em uma aplicação corporativa robusta de nível de produção, separando claramente o cliente (Frontend SPA), a camada de API de alta performance (Backend FastAPI), o armazenamento relacional persistente (PostgreSQL) e a camada de cache, sessões e filas em tempo real (Redis).

---

## 2. Componentes da Pilha Tecnológica

### 2.1. Frontend (Cliente)
- **Tecnologia**: React 19 + TypeScript + Tailwind CSS v4 + Vite.
- **Papel**: Interface de usuário responsiva (Portal do Colaborador, Área do Gestor e Painel Administrativo do DP).
- **Comunicação**: Clientes HTTP (Axios/Fetch) consumindo a API REST do FastAPI autenticada via tokens JWT Bearer.

### 2.2. Backend (API Server)
- **Tecnologia**: Python 3.12+ com **FastAPI** + Uvicorn + Pydantic v2.
- **Papel**: 
  - Fornecer endpoints RESTful protegidos por autenticação baseada em papéis (RBAC: Colaborador, Gestor, Analista DP, Administrador).
  - Validação rigorosa de dados de entrada com Pydantic.
  - Integração com banco de dados via SQLAlchemy (ORM) e Alembic (migrações).

### 2.3. Banco de Dados Relacional
- **Tecnologia**: **PostgreSQL 16+**.
- **Esquema Principal**:
  - `unidades`: Cadastro das 22 lojas do Grupo JRCA (AL, PB, RN, PE, AM) com marcas (Nissan, BYD, Mitsubishi, Ford, Bajaj, Triumph, Seminovos, Consórcios, Assinaturas).
  - `usuarios` / `colaboradores`: Perfis, cargos, departamentos, gestores e credenciais de acesso com controle de acesso departamental do DP.
  - `comunicados` e `publicacoes`: Feed social, avisos da diretoria e comunicados oficiais com controle de leitura.
  - `documentos` e `versoes`: Repositório de políticas e documentos corporativos com controle de versão exclusivo para o DP/Administração.
  - `holerites`: Gestão de contracheques individuais e comprovação de leitura.
  - `feriados_e_operacao`: Feriados nacionais, estaduais e municipais por loja, com regras de funcionamento especial cadastradas pelo DP.
  - `agendas` e `reservas`: Eventos corporativos e reservas de salas de reunião.

### 2.4. Cache, Sessões & Filas
- **Tecnologia**: **Redis 7+**.
- **Casos de Uso**:
  - **Sessões e Autenticação**: Armazenamento de tokens revogados (blacklist) e controle de sessões ativas por usuário.
  - **Cache de Relatórios e Métricas**: Caching de consultas pesadas de relatórios executivos e taxas de leitura de comunicados por unidade, reduzindo a carga no PostgreSQL.
  - **Gerenciamento de Tarefas / Filas (Opcional com Celery)**: Processamento assíncrono de geração e exportação de relatórios em CSV/PDF para a diretoria.

---

## 3. Fluxo de Execução Recomendado (Para Futura Implementação)

1. **Fase 1: Infraestrutura Docker Compose**
   - Configuração de containers para PostgreSQL, Redis, FastAPI Backend e React Frontend.
2. **Fase 2: Modelagem e Migrações (PostgreSQL + SQLAlchemy)**
   - Definição das tabelas relacionais e seeds iniciais com as 22 unidades reais do Grupo JRCA.
3. **Fase 3: Desenvolvimento da API (FastAPI)**
   - Implementação de autenticação JWT, endpoints de usuários, comunicados, documentos, agenda e relatórios executivos.
4. **Fase 4: Integração Frontend & Testes**
   - Substituição dos contextos em memória por chamadas assíncronas à API e validação completa de permissões RBAC.
