import { parseTopicsFromCSV } from "./csv";
import { Exam, StudySettings, Topic } from "./types";

export const DEFAULT_EXAM_ID = "exam-bnb";

export const DEFAULT_EXAM: Exam = {
  id: DEFAULT_EXAM_ID,
  name: "BNB — TI",
  board: "FGV",
  examDate: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const INITIAL_SEED_CSV = `Aula / Assunto,Bloco,Disciplina / Tópico,Código,Professor,Páginas,Onda,Semana Alvo,Prioridade,Nível Atual (Triagem),Horas Estimadas,Status,Questões Feitas,Acertos,% Acerto,Próxima Revisão,Observações / Estratégia FGV
"Interpretação de Texto, Semântica e Reescrita (FGV)",Conhecimentos Básicos,Português (FGV),PT-01,Lucas Lemos,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,6.0,A Estudar,0,0,,,"Gran T1 (Aulas 12-13 + exercícios). Maior filtro da FGV: focar em questões FGV 2022+."
"Coesão Textual, Conectivos, Preposições e Pronomes",Conhecimentos Básicos,Português (FGV),PT-02,Lucas Lemos,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,5.0,A Estudar,0,0,,,"Gran T1 (Aulas 7-11). FGV cobra muito substituição de conjunções e pronomes relativos."
"Tipologia Textual, Funções e Figuras de Linguagem",Conhecimentos Básicos,Português (FGV),PT-03,Lucas Lemos,0,Fixa (Toda Semana),Semanas 1-14,2 - Alta,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Gran T1 (Aulas 14-15). Diferenciar descrição, narração, dissertação e injunção."
"Gramática Aplicada FGV (Pontuação, Crase, Regência e Concordância)",Conhecimentos Básicos,Português (FGV),PT-04,Letícia Bastos,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,6.0,A Estudar,0,0,,,"Estudar via resolução comentada de questões FGV; usar PDFs sintéticos do T2 só para dúvidas pontuais."
"Lógica Proposicional, Tabelas-Verdade, Equivalências e Negações",Conhecimentos Básicos,RLM (FGV),RLM-01,Marcelo Leite / Pedro Campos,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,6.0,A Estudar,0,0,,,"Gran T1 (Aulas 1-12). Ver com calma: conectivos, De Morgan, equivalências da condicional e tabelas-verdade."
"Lógica de Argumentação, Diagramas Lógicos e 1ª Ordem",Conhecimentos Básicos,RLM (FGV),RLM-02,Marcelo Leite,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Gran T1 (Aulas 13-18+). Validade de argumentos, quantificadores e diagramas lógicos FGV."
"Conjuntos, Operações e Leis de De Morgan",Conhecimentos Básicos,RLM (FGV),RLM-03,Pedro Campos,0,Fixa (Toda Semana),Semanas 1-14,2 - Alta,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Gran T3 (Aulas 1-6). Problemas com 2 e 3 conjuntos e interpretação de enunciados longos da FGV."
"Análise Combinatória, Probabilidade e Problemas Matriciais",Conhecimentos Básicos,RLM (FGV),RLM-04,Marcelo Leite,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,5.0,A Estudar,0,0,,,"Gran T2 e T4. Tópico mais pesado de quantitativo na FGV: contagem, probabilidade e raciocínio matricial."
Modelagem Conceitual (MER/ERE) e Mapeamento Relacional,Conhecimentos Específicos,Banco de Dados e SQL,BD-01,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Gran BD T1 (Aulas 1-11). Revisão focada em cardinalidade, entidade fraca, ERE e mapeamento lógico + questões FGV."
"Normalização (1FN a 3FN, BCNF, 4FN e 5FN) e Integridade Referencial",Conhecimentos Específicos,Banco de Dados e SQL,BD-02,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Gran BD T1 (Aulas 12-15). Revisar dependências parcial/transitiva (1FN-3FN), BCNF, 4FN/5FN e focar em questões."
"SQL Base: DDL, DML, JOINs, Funções e Agregações",Conhecimentos Específicos,Banco de Dados e SQL,BD-03,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 3,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"Gran BD T1 (Aulas 16-20). Sintaxe SQL padrão, INNER/LEFT/RIGHT/FULL JOIN, GROUP BY, HAVING e tratamento de NULL."
"SQL Avançado FGV: Subqueries, CTEs, Views, Triggers e Consultas Complexas",Conhecimentos Específicos,Banco de Dados e SQL,BD-04,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 4,1 - Crítica,🔴 Estudo Completo,5.0,A Estudar,0,0,,,"Gran BD T1 + questões FGV. Treinar consultas complexas, CTE recursiva (caiu BNB 2018), EXISTS/IN e Window Functions."
"Transações, ACID, Isolamento, Concorrência e Performance/Índices",Conhecimentos Específicos,Banco de Dados e SQL,BD-05,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 5,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran BD T1 (SGBD/Transações/Performance). ACID, níveis de isolamento, dirty/phantom read, locks, B-Tree/Hash e tuning."
"Administração de SGBD: PostgreSQL, SQL Server e DB2 (Foco FGV)",Conhecimentos Específicos,Banco de Dados e SQL,BD-06,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 6,2 - Alta,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Gran BD T5 (filtrar só o específico de SGBD: arquitetura, GRANT/REVOKE, backups, EXPLAIN; pular SQL básico repetido)."
"Orientação a Objetos (Classes, Coesão/Acoplamento, Herança e Polimorfismo)",Conhecimentos Específicos,Algoritmos e POO,LP-01,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,"Gran Lógica T2 (Aulas 12-27+). Base já vista; aprofundar coesão/acoplamento, sobrescrita, interfaces e focar em questões FGV."
"Recursividade, Passagem de Parâmetros e Fluxogramas",Conhecimentos Específicos,Algoritmos e POO,LP-02,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 2,1 - Crítica,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Gran Lógica T1 (Aulas 22-29) e T2. FGV adora rastrear recursão passo a passo e diferenciar valor x referência."
"Estruturas de Dados (Listas, Pilhas, Filas, Árvores) e Complexidade Big-O",Conhecimentos Específicos,Algoritmos e POO,LP-03,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 3,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Pilhas (LIFO), filas (FIFO), listas encadeadas, árvores binárias/BST, percursos (pré/em/pós-ordem) e análise Big-O."
"Algoritmos de Ordenação e Busca (Bubble, Insertion, Selection, Merge e Quick Sort)",Conhecimentos Específicos,Algoritmos e POO,LP-04,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 4,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Lógica T2 (ordenação). Estudar com calma: passo a passo, estabilidade, melhor/pior caso de cada sort e busca binária."
"Java: JVM, Sintaxe, Tipos, Casting, Coleções e Exceções",Conhecimentos Específicos,Linguagens (Java e Python),LG-01,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"Gran Ling. T3 (Aulas 14-29+). Pular o básico de loops; focar em rastreamento de código, Strings, Collections e exceções."
"Java: POO na Prática (Herança, Static, Abstract, Interfaces e Generics)",Conhecimentos Específicos,Linguagens (Java e Python),LG-02,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 3,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Ling. T3 (POO Java). Pegadinhas clássicas FGV: method hiding (static), modificadores, construtores e polimorfismo."
"Python: Sintaxe, Estruturas (Listas, Tuplas, Dicts, Sets) e Slicing",Conhecimentos Específicos,Linguagens (Java e Python),LG-03,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 4,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"Gran Ling. T8 (Aulas 1-12+). Foco em mutabilidade, slicing negativo, list/dict comprehension e cópia rasa x profunda."
"Python: Funções, Lambda, Escopo, POO e Manipulação de Arquivos",Conhecimentos Específicos,Linguagens (Java e Python),LG-04,Rogério Araújo,0,Onda 1 - Core FGV (Sem 1-6),Semana 5,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Gran Ling. T8 (parte final). *args/**kwargs, lambda/map/filter, escopo LEGB, classes em Python e questões FGV."
"Engenharia de Requisitos, Histórias de Usuário e Critérios de Aceitação",Conhecimentos Específicos,Engenharia de Software,ES-01,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),3.5,A Estudar,0,0,,,"Gran Eng. Soft. T1. Funcionais x não funcionais, técnicas de elicitação, rastreabilidade, histórias e critérios de aceitação."
"Métodos Ágeis: Scrum, Kanban, MVP e Processo Iterativo/Incremental",Conhecimentos Específicos,Engenharia de Software,ES-02,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,"Gran Eng. Soft. T1 (Aulas 24-29+). Guia do Scrum atualizado (papéis, eventos, artefatos, compromissos), Kanban (WIP) e MVP."
"Testes de Software (Unitário, Integração, Funcional, Carga e Técnicas)",Conhecimentos Específicos,Engenharia de Software,ES-03,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 4,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Eng. Soft. T1 (Aulas 14-23). Tema fortíssimo na FGV/BNB: caixa-preta, caixa-branca, regressão, carga e aceitação."
"Práticas de Qualidade: TDD, BDD, ATDD e Automação de Testes",Conhecimentos Específicos,Engenharia de Software,ES-04,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 5,2 - Alta,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Gran Eng. Soft. T1. Ciclo Red-Green-Refactor (TDD), Given-When-Then (BDD), ATDD e pirâmide de automação de testes."
"Estilos Arquiteturais: Cliente-Servidor, 3 Camadas, MVC e Hexagonal",Conhecimentos Específicos,Arquitetura e APIs,ARQ-01,Ana Júlia / Gunter Amorim,0,Onda 1 - Core FGV (Sem 1-6),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Gran Arq. T1 (Aulas 5-8) + T2 (não duplicar). Separar bem MVC x 3 Camadas e portas/adaptadores na Hexagonal."
"Microsserviços, SOA, Arquitetura Orientada a Eventos e Mensageria",Conhecimentos Específicos,Arquitetura e APIs,ARQ-02,Ana Júlia / Vitor Kessler,0,Onda 1 - Core FGV (Sem 1-6),Semana 3,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Gran Arq. T1 (Aulas 9-10, 13-14), T3 e T10. Monolito x Microsserviços, Serverless, EDA, filas/tópicos e mensageria."
"APIs e Interoperabilidade: REST, SOAP, JSON, XML/XSLT/WSDL e API Gateway",Conhecimentos Específicos,Arquitetura e APIs,ARQ-03,Ana Júlia / Gunter Amorim,0,Onda 1 - Core FGV (Sem 1-6),Semana 5,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Arq. T6 e T11. Verbos HTTP/idempotência, REST vs SOAP, API Gateway, XML/XSD/XPath/XSLT/WSDL e JSON."
Gerência de Configuração e Versionamento com Git,Conhecimentos Específicos,Arquitetura e APIs,ARQ-04,Washington Almeida,0,Onda 1 - Core FGV (Sem 1-6),Semana 6,2 - Alta,🟡 Já vi (Revisão Rápida),2.0,A Estudar,0,0,,,"Gran Arq. T13 (Aulas 1-3). Fluxo working/staging/repo, merge x rebase, cherry-pick, stash, reset x revert e Git Flow."
"Bancos Não Relacionais (NoSQL): 4 Famílias, CAP, BASE e MongoDB",Conhecimentos Específicos,Dados Complementares (NoSQL e BI),BD-07,Vitor Kessler,0,Onda 2 - Núcleo (Sem 7-11),Semana 7,1 - Crítica,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Gran BD T2 (Aulas 1-7). Chave-Valor, Documento, Colunar e Grafo; Teorema CAP, BASE e operações básicas em MongoDB."
"Business Intelligence: Data Warehouse, Data Mart, OLAP e Modelo Dimensional",Conhecimentos Específicos,Dados Complementares (NoSQL e BI),BD-08,Vitor Kessler,0,Onda 2 - Núcleo (Sem 7-11),Semana 8,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Gran BD T3 (Aulas 1-4, 7-9). OLTP x OLAP, Star Schema x Snowflake, fato/dimensão e operações OLAP (drill-down, roll-up, slice, dice)."
"Integração de Dados: ETL x ELT, Pipelines e Conceitos de Self BI",Conhecimentos Específicos,Dados Complementares (NoSQL e BI),BD-09,Vitor Kessler,0,Onda 2 - Núcleo (Sem 7-11),Semana 9,2 - Alta,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Gran BD T3 (Aulas 5-6, 10-12). Etapas de ETL/ELT, integração de bases e conceitos gerais de Self BI / Power BI."
"Padrões de Projeto GoF: Criacionais e Estruturais (Foco FGV)",Conhecimentos Específicos,Design Patterns e Spring,ARQ-05,Júlio Leitão,0,Onda 2 - Núcleo (Sem 7-11),Semana 7,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Gran Arq. T5 (Aulas 1-9). Factory Method, Abstract Factory, Builder, Singleton, Adapter, Decorator, Facade e Proxy."
Padrões de Projeto GoF: Comportamentais e AntiPatterns,Conhecimentos Específicos,Design Patterns e Spring,ARQ-06,Júlio Leitão,0,Onda 2 - Núcleo (Sem 7-11),Semana 8,1 - Crítica,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Gran Arq. T5 (Aulas 10-13). Strategy, Observer, Command, Chain of Responsibility, State, Template Method e exercícios."
Persistência ORM (JPA/Hibernate) e Ecossistema Spring Boot,Conhecimentos Específicos,Design Patterns e Spring,ARQ-07,Gunter Amorim,0,Onda 2 - Núcleo (Sem 7-11),Semana 10,2 - Alta,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Arq. T9 + Ling. T4. Mapeamento ORM, ciclo de vida de entidades, Injeção de Dependência, Spring Boot/MVC e Eureka/Gateway."
Conteinerização: Docker e Kubernetes (Arquitetura e Segurança),Conhecimentos Específicos,"Infra, Cloud e DevOps",INF-01,Vitor Kessler,0,Onda 2 - Núcleo (Sem 7-11),Semana 7,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Arq. T8 (Aulas 1-5, 7-11, 13-14; pular Rancher e Harbor). Dockerfile, volumes/redes, Pods/Services e segurança de containers."
DevOps e Integração/Entrega Contínua (CI/CD),Conhecimentos Específicos,"Infra, Cloud e DevOps",INF-02,Gabriel Pacheco,0,Onda 2 - Núcleo (Sem 7-11),Semana 8,1 - Crítica,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Gran Arq. T12 (Aulas 1-3). Cultura DevOps, pipeline CI/CD, deploy contínuo e observabilidade."
"Computação em Nuvem: Modelos, Arquitetura e AWS Essencial",Conhecimentos Específicos,"Infra, Cloud e DevOps",INF-03,Vitor Kessler,0,Onda 2 - Núcleo (Sem 7-11),Semana 9,1 - Crítica,🟡 Já vi (Revisão Rápida),3.5,A Estudar,0,0,,,"Gran Cloud T1 (Aulas 1-9). IaaS/PaaS/SaaS, pública/privada/híbrida, regiões/AZs, elasticidade e serviços core AWS."
"Protocolos HTTP/HTTPS e Criptografia (Simétrica, Assimétrica, Hash e ICP)",Conhecimentos Específicos,"Infra, Cloud e DevOps",INF-04,Edward Melo / Jósis Alves,0,Onda 2 - Núcleo (Sem 7-11),Semana 10,1 - Crítica,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Gran Ling. T9 e T11. Métodos/status/cabeçalhos HTTP/HTTPS, AES x RSA, SHA, assinatura digital, certificados e ICP-Brasil."
"HTML5 e CSS3 Essencial para FGV (Tags Semânticas, Seletores e Box Model)",Conhecimentos Específicos,Front-End Essencial (Web),WEB-01,Ana Júlia,0,Onda 2 - Núcleo (Sem 7-11),Semana 9,2 - Alta,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Gran Ling. T6 (filtrar semântica, formulários, seletores, box model, especificidade e aula de exercícios FGV)."
"JavaScript Essencial (Tipos, Funções, DOM, Fetch/SPA e Questões FGV)",Conhecimentos Específicos,Front-End Essencial (Web),WEB-02,Ana Júlia,0,Onda 2 - Núcleo (Sem 7-11),Semana 10,2 - Alta,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,"Gran Ling. T7 + Arq. T1 (SPA/WebSocket). Tipos/coerção, escopo/funções, DOM, async/Fetch API e questões FGV (pular BOM detalhado)."
"Segurança em Aplicações Web (OWASP Top 10, SQLi, XSS, CSRF, OAuth2/JWT) e LGPD",Lacuna BNB (Buscar Material),Segurança Web (OWASP e LGPD),SEG-01,Buscar material / Questões FGV,0,Onda 2 - Núcleo (Sem 7-11),Semana 11,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Lacuna crítica do Gran para FGV TI: vulnerabilidades web (OWASP), OAuth2, JWT, MFA e princípios da LGPD."
"Data Lakes e Big Data (Vs, Hadoop, Spark, Kafka e Data Mesh — Conceitual)",Conhecimentos Específicos,Dados Avançados e Governança,BD-10,Vitor Kessler,0,Onda 3 - Cauda (Sem 12-14),Semana 12,3 - Média,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Gran BD T8 (focar visão conceitual de Data Lake x DW, Hadoop/HDFS, Spark, Kafka e Data Mesh)."
"Governança de Dados, Qualidade, DAMA-DMBOK e Metadados",Conhecimentos Específicos,Dados Avançados e Governança,BD-11,Vitor Kessler,0,Onda 3 - Cauda (Sem 12-14),Semana 13,3 - Média,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Gran BD T4 (Aulas 1-5; pular GED), T6 e T7. Áreas do DMBOK, qualidade de dados, dados mestres e metadados."
"IA e Machine Learning Resumido para FGV (Conceitos, Overfitting e Métricas)",Conhecimentos Específicos,"IA, Métricas e IaC (Enxuto)",CAUDA-01,Vitor Kessler,0,Onda 3 - Cauda (Sem 12-14),Semana 12,2 - Alta,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Enxugado de 26,5h (Gran Ling. T13): supervisionado x não supervisionado, matriz de confusão, precisão/recall/F1, overfitting e conceitos de Deep Learning/PLN."
Análise por Pontos de Função (IFPUG/NESMA) e Governança (ITIL/COBIT),Conhecimentos Específicos,"IA, Métricas e IaC (Enxuto)",CAUDA-02,Washington Almeida,0,Onda 3 - Cauda (Sem 12-14),Semana 13,3 - Média,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Gran Eng. Soft. T1 (PF: ALI, AIE, EE, CE, SE) + revisar ITIL 4/COBIT só se vier confirmado no edital."
Infraestrutura como Código (IaC — Conceitos e Ansible Básico),Conhecimentos Específicos,"IA, Métricas e IaC (Enxuto)",CAUDA-03,Cleirton Monte,0,Onda 3 - Cauda (Sem 12-14),Semana 14,3 - Média,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Gran Cloud T2 (Aulas 1-2 e visão geral de Ansible; pular detalhes de Puppet/Chef)."
"Lógica Inicial Básica (Variáveis, If, Loops, Arrays) — Já Dominado",Cortado (Pré-Edital),Algoritmos e POO,CORT-01,Rogério Araújo,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"Base inicial de programação já dominada; ir direto para recursividade, ED, ordenação e POO."
"UX/UI, Prototipação, Usabilidade e Storytelling (Gran Eng. Soft. T2)",Cortado (Pré-Edital),Engenharia de Software,CORT-02,Tiago Chaves Oliveira,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"Cortado estrategicamente no pré-edital FGV para priorizar o core técnico."
"Desenvolvimento Mobile Duplicado (Android/Kotlin, iOS/Swift, React Native e Ionic)",Cortado (Pré-Edital),Linguagens (Java e Python),CORT-03,Gunter Amorim / Júlio Leitão,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"~11,4h duplicadas entre Arq. T14, Ling. T2 e T10; só reavaliar se vier forte no edital."
"Servidores de Aplicação Legados (Tomcat, JBoss e WildFly)",Cortado (Pré-Edital),Arquitetura e APIs,CORT-04,Gunter Amorim,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"Gran Arq. T7 (2,5h). Baixíssimo retorno no pré-edital FGV frente a Docker/K8s/Cloud."
"Low/No Code, RPA, .NET Core e GED (Reavaliar só no pós-edital)",Cortado (Pré-Edital),Linguagens (Java e Python),CORT-05,Diversos,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"Tópicos periféricos do Gran; só puxar para a cauda se confirmarem no edital publicado."
Gramática Exaustiva do Zero (60 aulas T2 — substituir por questões FGV),Cortado (Pré-Edital),Português (FGV),CORT-06,Letícia Bastos,0,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"Substituído por PT-04 (gramática aplicada via questões comentadas FGV)."`;

export function getSeedTopics(): Topic[] {
  return parseTopicsFromCSV(INITIAL_SEED_CSV, DEFAULT_EXAM_ID);
}

export const DEFAULT_SETTINGS: StudySettings = {
  id: `settings-${DEFAULT_EXAM_ID}`,
  examId: DEFAULT_EXAM_ID,
  weeklyGoalHours: 20,
  defaultBlockMinutes: 90,
  activeWave: "Onda 1 - Core FGV (Sem 1-6)",
  includeFixedSubjects: true,
  accuracyTarget: 75,
};

export function createDefaultSettingsForExam(
  examId: string,
  activeWave: string = "Todas as Ondas"
): StudySettings {
  return {
    id: `settings-${examId}`,
    examId,
    weeklyGoalHours: 20,
    defaultBlockMinutes: 90,
    activeWave,
    includeFixedSubjects: true,
    accuracyTarget: 75,
  };
}
