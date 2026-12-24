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
Interpretação de Texto e Semântica FGV,Conhecimentos Básicos,Português (FGV),PT-01,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,14.0,A Estudar,0,0,,,Foco 100% em questões FGV (2022+). Maior filtro da banca.
"Coesão, Coerência e Reescrita de Frases",Conhecimentos Básicos,Português (FGV),PT-02,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,12.0,A Estudar,0,0,,,FGV cobra muito equivalência semântica e substituição de conectivos.
"Sintaxe, Pontuação, Crase e Regência (Padrão FGV)",Conhecimentos Básicos,Português (FGV),PT-03,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,10.0,A Estudar,0,0,,,Estudar gramática aplicada ao texto via resolução comentada.
"Tipologia Textual, Modos de Organização e Figuras",Conhecimentos Básicos,Português (FGV),PT-04,A definir,0,Fixa (Toda Semana),Semanas 1-14,2 - Alta,🔴 Estudo Completo,8.0,A Estudar,0,0,,,"Clássico da FGV: diferenciar descrição, narração, dissertação e injunção."
"Lógica Proposicional, Equivalências e Tabelas-Verdade",Conhecimentos Básicos,RLM (FGV),RLM-01,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🟡 Já vi (Revisão Rápida),10.0,A Estudar,0,0,,,"Negações (De Morgan), equivalências da condicional e argumentação."
"Conjuntos, Diagramas Lógicos e Associações",Conhecimentos Básicos,RLM (FGV),RLM-02,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🟡 Já vi (Revisão Rápida),8.0,A Estudar,0,0,,,Enunciados longos da FGV; treinar montagem rápida de tabelas.
Análise Combinatória e Probabilidade,Conhecimentos Básicos,RLM (FGV),RLM-03,A definir,0,Fixa (Toda Semana),Semanas 1-14,1 - Crítica,🔴 Estudo Completo,12.0,A Estudar,0,0,,,Tópico mais pesado de quantitativo na FGV. Praticar muito.
"Matemática Básica: Porcentagem, Razão, Proporção e Sequências",Conhecimentos Básicos,RLM (FGV),RLM-04,A definir,0,Fixa (Toda Semana),Semanas 1-14,2 - Alta,🟡 Já vi (Revisão Rápida),8.0,A Estudar,0,0,,,Foco em velocidade de cálculo e interpretação de problemas.
Orientação a Objetos,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A01,Rogério Araújo,106,Onda 1 - Base (Sem 1-5),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),3.5,A Estudar,0,0,,,"Foco em encapsulamento, herança, polimorfismo, abstração e interfaces."
Java - Básico da Linguagem - Parte I,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A02,Rogério Araújo,130,Onda 1 - Base (Sem 1-5),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,"Treinar rastreamento de código (saída de laços, tipos, operadores)."
Java - Básico da Linguagem - Parte II,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A03,Rogério Araújo,147,Onda 1 - Base (Sem 1-5),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"Coleções, strings, exceções e leitura de trechos de código."
Java - POO,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A04,Rogério Araújo,144,Onda 1 - Base (Sem 1-5),Semana 3,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"FGV ama questões com herança, sobrescrita, classes abstratas e modificadores."
Python - Parte I,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A05,Rogério Araújo,61,Onda 1 - Base (Sem 1-5),Semana 3,1 - Crítica,🟡 Já vi (Revisão Rápida),2.0,A Estudar,0,0,,,"Sintaxe base, tipagem dinâmica, estruturas de controle."
Python - Parte II,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A06,Rogério Araújo,146,Onda 1 - Base (Sem 1-5),Semana 4,1 - Crítica,🟡 Já vi (Revisão Rápida),4.5,A Estudar,0,0,,,"Listas, tuplas, dicionários, sets, slicing e list comprehension (queridinho da FGV)."
Python - Parte III,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A07,Rogério Araújo,167,Onda 1 - Base (Sem 1-5),Semana 4,1 - Crítica,🔴 Estudo Completo,5.5,A Estudar,0,0,,,"Funções, lambda, escopo, POO em Python e manipulação de arquivos."
Python - Parte IV,Conhecimentos Específicos,"Tópico 5 - POO, Java e Python",T5-A08,Rogério Araújo,118,Onda 1 - Base (Sem 1-5),Semana 5,2 - Alta,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Bibliotecas comuns, tratamento de exceções e questões FGV."
Engenharia de Requisitos de Software - Parte I,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A01,RODRIGO GOMES,86,Onda 1 - Base (Sem 1-5),Semana 1,1 - Crítica,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Funcionais x não funcionais, técnicas de elicitação. Muito cobrado no BNB."
Engenharia de Requisitos de Software - Parte II,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A02,RODRIGO GOMES,63,Onda 1 - Base (Sem 1-5),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Validação, rastreabilidade, histórias de usuário e critérios de aceitação."
Processos Ágeis - Scrum - Parte I,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A03,RODRIGO GOMES,95,Onda 1 - Base (Sem 1-5),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Usar o Guia do Scrum atualizado: responsabilidades, eventos e artefatos."
Processos Ágeis - Scrum - Parte II,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A04,RODRIGO GOMES,77,Onda 1 - Base (Sem 1-5),Semana 3,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Compromissos (Meta do Produto, Meta da Sprint, DoD) e cenários práticos FGV."
Processos Ágeis - XP,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A05,RODRIGO GOMES,100,Onda 1 - Base (Sem 1-5),Semana 3,2 - Alta,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Práticas do XP (Planning Game, Pair Programming, TDD, refatoração). Caiu no BNB 2018."
Kanban,Conhecimentos Específicos,Tópico 3 - Eng. de Software e Ágil,T3-A06,RODRIGO GOMES,78,Onda 1 - Base (Sem 1-5),Semana 4,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Limite de WIP, lead time, cycle time, sistema puxado e comparativo com Scrum."
Arquitetura MVC e Arquitetura em 3 Camadas,Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A01,Gunter Amorim,80,Onda 1 - Base (Sem 1-5),Semana 2,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Separar bem responsabilidades de Model, View e Controller (caiu no BNB 2018)."
Arquitetura Cliente-Servidor e Arquitetura REST,Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A02,Gunter Amorim,73,Onda 1 - Base (Sem 1-5),Semana 3,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Restrições REST, verbos HTTP, idempotência, códigos de status e HATEOAS."
"Padrões XML, XSLT, UDDI, WSDL, SOAP e JSON",Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A03,Gunter Amorim,128,Onda 1 - Base (Sem 1-5),Semana 4,2 - Alta,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Foco em estrutura XML/JSON, SOAP vs REST e papel de WSDL/XSLT."
"Interoperabilidade - Rest, Soap, Websocket, Webhook, gRPC, webRTC e GraphQL",Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A04,Gunter Amorim,99,Onda 1 - Base (Sem 1-5),Semana 5,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Assunto muito atual na FGV: comparar casos de uso entre REST, GraphQL, gRPC e WebSocket."
"Single Page Application (SPA), AJAX e WebSocket",Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A05,Gunter Amorim,99,Onda 1 - Base (Sem 1-5),Semana 5,2 - Alta,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Ciclo de requisições assíncronas, DOM e comunicação bidirecional."
"HTML5, DHTML, CSS3 e Javascript",Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A06,Gunter Amorim,101,Onda 1 - Base (Sem 1-5),Semana 5,2 - Alta,🟡 Já vi (Revisão Rápida),3.5,A Estudar,0,0,,,"Substitui a Aula 1 do Tópico 1. Foco em tags semânticas, seletores CSS e JS básico."
Engenharia de Requisitos (DUPLICADA),Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A07,Gunter Amorim,80,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,DUPLICADA: já coberta em profundidade nas Aulas 1 e 2 do Tópico 3.
"Usabilidade e Acessibilidade - UX, UI, eMAG e WCAG",Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A08,Gunter Amorim,78,Onda 2 - Núcleo (Sem 6-10),Semana 6,2 - Alta,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Heurísticas de Nielsen, percurso cognitivo (caiu no BNB 2018) e diretrizes WCAG/eMAG."
Linguagem C# e .NET - Parte I,Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A09,Gunter Amorim,98,Onda 3 - Cauda (Sem 11-14),Semana 11,3 - Média,🔴 Estudo Completo,3.5,A Estudar,0,0,,,Estudar mais leve no pré-edital; só aprofundar se o edital confirmar .NET.
Linguagem C# e .NET - Parte II,Conhecimentos Específicos,"Tópico 4 - Arq. Web, APIs e .NET",T4-A10,Gunter Amorim,95,Onda 3 - Cauda (Sem 11-14),Semana 11,3 - Média,🔴 Estudo Completo,3.5,A Estudar,0,0,,,Foco em diferenças conceituais para Java e arquitetura .NET Core.
HTML (DUPLICADA),Conhecimentos Específicos,"Tópico 1 - Web, HTTP, NoSQL, Cloud e Mobile",T1-A01,Gabriela Moniz,85,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,"DUPLICADA: já coberta em HTML5, CSS3 e JS (Tópico 4, Aula 6)."
Protocolos de Redes - HTTP,Conhecimentos Específicos,"Tópico 1 - Web, HTTP, NoSQL, Cloud e Mobile",T1-A02,Gabriela Moniz,72,Onda 2 - Núcleo (Sem 6-10),Semana 6,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Métodos, cabeçalhos, cookies, sessões, HTTPS/TLS e HTTP/2 e HTTP/3."
Bancos Não Relacionais (NoSQL),Conhecimentos Específicos,"Tópico 1 - Web, HTTP, NoSQL, Cloud e Mobile",T1-A04,Gabriela Moniz,72,Onda 2 - Núcleo (Sem 6-10),Semana 6,1 - Crítica,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"4 famílias (Chave-Valor, Documento, Colunar, Grafo), Teorema CAP e BASE."
Computação na Nuvem,Conhecimentos Específicos,"Tópico 1 - Web, HTTP, NoSQL, Cloud e Mobile",T1-A05,Gabriela Moniz,69,Onda 2 - Núcleo (Sem 6-10),Semana 7,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"IaaS/PaaS/SaaS, pública/privada/híbrida, elasticidade e disponibilidade (caiu no BNB 2018)."
Desenvolvimento para Dispositivos Móveis - Android e IOS,Conhecimentos Específicos,"Tópico 1 - Web, HTTP, NoSQL, Cloud e Mobile",T1-A03,Gabriela Moniz,104,Onda 3 - Cauda (Sem 11-14),Semana 12,4 - Baixa,🔴 Estudo Completo,3.5,A Estudar,0,0,,,Deixar para a reta final; confirmar se virá no edital do BNB.
Administração de Sistemas Operacionais - Parte I,Conhecimentos Específicos,Tópico 6 - SO e Criptografia,T6-A01,Cleirton Monte,76,Onda 2 - Núcleo (Sem 6-10),Semana 7,2 - Alta,🟡 Já vi (Revisão Rápida),3.0,A Estudar,0,0,,,"Processos, threads, estados e algoritmos de escalonamento."
Administração de Sistemas Operacionais - Parte II,Conhecimentos Específicos,Tópico 6 - SO e Criptografia,T6-A02,Cleirton Monte,66,Onda 2 - Núcleo (Sem 6-10),Semana 7,2 - Alta,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"Sincronização, semáforos, mutex, deadlocks e sistemas de arquivos."
Criptografia - Parte I,Conhecimentos Específicos,Tópico 6 - SO e Criptografia,T6-A03,Cleirton Monte,74,Onda 2 - Núcleo (Sem 6-10),Semana 8,1 - Crítica,🔴 Estudo Completo,3.5,A Estudar,0,0,,,"Simétrica (AES) x Assimétrica (RSA), hash (SHA) e propriedades de segurança."
Criptografia - Parte II,Conhecimentos Específicos,Tópico 6 - SO e Criptografia,T6-A04,Cleirton Monte,90,Onda 2 - Núcleo (Sem 6-10),Semana 8,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Assinatura digital, certificação digital e ICP-Brasil (caiu no BNB 2018)."
Arquitetura de Software,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A01,Jósis Alves,96,Onda 2 - Núcleo (Sem 6-10),Semana 7,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Microsserviços, arquitetura orientada a eventos, mensageria e padrões arquiteturais."
Containers e Orquestração,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A02,Jósis Alves,48,Onda 2 - Núcleo (Sem 6-10),Semana 8,1 - Crítica,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Estudar em sequência com Docker (T2-A01). Foco em Kubernetes (Pods, Nodes, Services)."
Segurança em Cloud-Native,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A03,Jósis Alves,56,Onda 2 - Núcleo (Sem 6-10),Semana 8,2 - Alta,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"IAM, modelo de responsabilidade compartilhada, Zero Trust e DevSecOps."
Persistência e Integração de Dados,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A04,Jósis Alves,91,Onda 2 - Núcleo (Sem 6-10),Semana 9,1 - Crítica,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"ETL, integração de bases, mensageria e frameworks de persistência."
Banco de Dados - Integração com Aplicações: Conexão via JDBC/ODBC e ORM,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A10,Jósis Alves,56,Onda 2 - Núcleo (Sem 6-10),Semana 9,1 - Crítica,🟡 Já vi (Revisão Rápida),2.5,A Estudar,0,0,,,"JPA/Hibernate, JDBC/ODBC, mapeamento objeto-relacional e pool de conexões."
Arquitetura e Ecossistema Spring,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A07,Jósis Alves,96,Onda 2 - Núcleo (Sem 6-10),Semana 9,2 - Alta,🔴 Estudo Completo,4.0,A Estudar,0,0,,,"Injeção de dependência, Spring Boot, Spring MVC/Data/Security (muito forte em bancos)."
"Ciências de Dados, BI e Analytics",Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A08,Jósis Alves,100,Onda 2 - Núcleo (Sem 6-10),Semana 10,2 - Alta,🔴 Estudo Completo,4.5,A Estudar,0,0,,,"Data Warehouse, OLAP x OLTP, Star Schema, Snowflake e ETL (caiu na Dataprev 2026)."
Arquitetura de Desenvolvimento da PDPJ-Br (FORA DO ESCOPO),Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A05,Jósis Alves,107,Cortar / Ignorar,N/A,0 - Ignorar,🟢 Cortada,0.0,Descartada,0,0,,,FORA DO ESCOPO: Plataforma do Poder Judiciário; não cai no BNB.
Qualidade de Dados e MLOps,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A09,Jósis Alves,124,Onda 3 - Cauda (Sem 11-14),Semana 13,3 - Média,🔴 Estudo Completo,4.5,A Estudar,0,0,,,Estudar após fechar BI e base de Machine Learning.
Desenvolvimento Mobile Cross Platform,Conhecimentos Específicos,"Tópico 7 - Arq. Moderna, Spring e Dados",T7-A06,Jósis Alves,62,Onda 3 - Cauda (Sem 11-14),Semana 13,4 - Baixa,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Flutter, React Native, PWA. Prioridade baixa até sair o edital."
Conteinerização e Docker,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A01,Vitor Kessler,69,Onda 2 - Núcleo (Sem 6-10),Semana 6,1 - Crítica,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Dockerfile, imagens, volumes, redes e diferença entre VM e container."
DevOps,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A02,Vitor Kessler,56,Onda 2 - Núcleo (Sem 6-10),Semana 6,1 - Crítica,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Cultura DevOps, CI/CD, IaC e observabilidade (caiu no BNB 2018 e Dataprev 2026)."
Inteligência Artificial - Introdução,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A03,Vitor Kessler,72,Onda 3 - Cauda (Sem 11-14),Semana 11,3 - Média,🔴 Estudo Completo,3.0,A Estudar,0,0,,,"Conceitos gerais, agentes e busca. Tema crescente na FGV."
Inteligência Artificial - Aprendizado Supervisionado - Parte I,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A04,Vitor Kessler,58,Onda 3 - Cauda (Sem 11-14),Semana 11,3 - Média,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Classificação vs Regressão, Árvores de Decisão, KNN."
Inteligência Artificial - Aprendizado Supervisionado - Parte II,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A05,Vitor Kessler,59,Onda 3 - Cauda (Sem 11-14),Semana 12,3 - Média,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"SVM, Naive Bayes, Random Forest e Ensemble."
Inteligência Artificial - Aprendizado Não Supervisionado,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A06,Vitor Kessler,57,Onda 3 - Cauda (Sem 11-14),Semana 12,3 - Média,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Clusterização (K-means), regras de associação e redução de dimensionalidade."
"Overfitting, Underfitting e Métricas de Classificação",Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A07,Vitor Kessler,58,Onda 3 - Cauda (Sem 11-14),Semana 12,2 - Alta,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Matriz de confusão, precisão, recall, F1-score, ROC/AUC (FGV adora calcular isso)."
"Redes Neurais, Regressão e Aprendizado por Reforço",Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A08,Vitor Kessler,56,Onda 3 - Cauda (Sem 11-14),Semana 13,3 - Média,🔴 Estudo Completo,2.5,A Estudar,0,0,,,"Conceitos de Deep Learning, backpropagation e LLMs."
Big Data - Parte I,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A09,Vitor Kessler,54,Onda 3 - Cauda (Sem 11-14),Semana 13,3 - Média,🔴 Estudo Completo,2.0,A Estudar,0,0,,,"Os Vs do Big Data, Data Lake x Data Warehouse, ecossistema Hadoop."
Big Data - Parte II,Conhecimentos Específicos,"Tópico 2 - DevOps, IA e Big Data",T2-A10,Vitor Kessler,55,Onda 3 - Cauda (Sem 11-14),Semana 14,3 - Média,🔴 Estudo Completo,2.0,A Estudar,0,0,,,"Spark, Kafka, processamento batch x streaming."
Banco de Dados Relacional: Modelagem (MER/DER) e Normalização (1FN a 3FN),Lacuna BNB (Buscar Material),Banco de Dados e SQL,LAC-01,Buscar material,0,Onda 1 - Base (Sem 1-5),Semana 4,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,"Obrigatório! Não veio no JSON, mas é certeza absoluta em prova de TI da FGV."
"SQL Avançado: JOINs, Subqueries, Agregações, CTEs, Views e Transações ACID",Lacuna BNB (Buscar Material),Banco de Dados e SQL,LAC-02,Buscar material,0,Onda 1 - Base (Sem 1-5),Semana 5,1 - Crítica,🟡 Já vi (Revisão Rápida),6.0,A Estudar,0,0,,,Treinar consultas SQL complexas da FGV (caiu CTE recursiva no BNB 2018).
"Estruturas de Dados e Algoritmos (Listas, Pilhas, Filas, Árvores e Ordenação)",Lacuna BNB (Buscar Material),Algoritmos e ED,LAC-03,Buscar material,0,Onda 2 - Núcleo (Sem 6-10),Semana 8,1 - Crítica,🟡 Já vi (Revisão Rápida),5.0,A Estudar,0,0,,,"Complexidade Big-O, Bubble/Quick/Merge Sort, buscas (caiu pesado no BNB 2018)."
"Testes de Software e Qualidade (Unitário, Integração, Regressão, Caixa-Preta/Branca)",Lacuna BNB (Buscar Material),Eng. de Software,LAC-04,Buscar material,0,Onda 2 - Núcleo (Sem 6-10),Semana 9,1 - Crítica,🟡 Já vi (Revisão Rápida),4.0,A Estudar,0,0,,,Caiu em bloco inteiro no BNB 2018 e é tema clássico na FGV.
"Padrões de Projeto (GoF e GRASP), Clean Code e Refatoração",Lacuna BNB (Buscar Material),Arquitetura e Design,LAC-05,Buscar material,0,Onda 2 - Núcleo (Sem 6-10),Semana 10,1 - Crítica,🔴 Estudo Completo,5.0,A Estudar,0,0,,,"Factory, Builder, Singleton, Strategy, Observer, SOLID e débito técnico."
"Segurança em Aplicações Web (OWASP Top 10, CSRF, XSS, SQLi) e LGPD",Lacuna BNB (Buscar Material),Segurança da Informação,LAC-06,Buscar material,0,Onda 2 - Núcleo (Sem 6-10),Semana 10,1 - Crítica,🔴 Estudo Completo,5.0,A Estudar,0,0,,,"Complementa Criptografia (T6). OAuth2, JWT, MFA e LGPD."
"Governança e Gestão de TI (ITIL 4, COBIT 2019, BPMN e Pontos de Função)",Lacuna BNB (Buscar Material),Governança de TI,LAC-07,Buscar material,0,Onda 3 - Cauda (Sem 11-14),Semana 14,2 - Alta,🔴 Estudo Completo,6.0,A Estudar,0,0,,,DNA histórico do BNB (discursiva de 2018 foi inteira de ITIL).`;

export function getSeedTopics(): Topic[] {
  return parseTopicsFromCSV(INITIAL_SEED_CSV, DEFAULT_EXAM_ID);
}

export const DEFAULT_SETTINGS: StudySettings = {
  id: `settings-${DEFAULT_EXAM_ID}`,
  examId: DEFAULT_EXAM_ID,
  weeklyGoalHours: 20,
  defaultBlockMinutes: 90,
  activeWave: "Onda 1 - Base (Sem 1-5)",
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
