# Docker artifacts removed

This repository previously included Dockerfiles and a docker-compose orchestration for the mock DL and RAG services. Per developer request, the Docker-related files have been removed or disabled. You can still run the services locally using Node.js:

Start the mock DL server:

```bash
node services/dl_mock_server.js
```

Start the RAG server (in another terminal):

```bash
node services/rag_server.js
```

You can then call the RAG endpoint at `http://localhost:8002/api/rag/explain`.
