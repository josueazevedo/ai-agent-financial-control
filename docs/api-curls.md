# Exemplos `curl` da API

Configure a URL base antes de executar os exemplos. As rotas não exigem autenticação.
Os IDs `1` são exemplos: substitua-os por IDs existentes. As respostas de criação incluem o ID no cabeçalho `Location`.

```sh
export BASE_URL="${BASE_URL:-http://10.77.0.1:10003}"
```

## Health

```sh
curl -i "$BASE_URL/health"
```

## Usuários

Listar usuários:

```sh
curl -i "$BASE_URL/users"
```

Buscar usuário por ID:

```sh
curl -i "$BASE_URL/users/1"
```

Criar usuário:

```sh
curl -i -X POST "$BASE_URL/users" \
  -H "Content-Type: application/json" \
  -d '{"name":"Ana Exemplo","username":null,"chatId":"curl-example-chat","status":"ATIVO"}'
```

Atualizar usuário parcialmente:

```sh
curl -i -X PATCH "$BASE_URL/users/1" \
  -H "Content-Type: application/json" \
  -d '{"status":"INATIVO"}'
```

Excluir usuário:

```sh
curl -i -X DELETE "$BASE_URL/users/1"
```

A exclusão de um usuário também remove suas despesas e históricos de execução, conforme as relações do banco.

## Categorias

Listar categorias:

```sh
curl -i "$BASE_URL/categories"
```

Buscar categoria por ID:

```sh
curl -i "$BASE_URL/categories/1"
```

Criar categoria:

```sh
curl -i -X POST "$BASE_URL/categories" \
  -H "Content-Type: application/json" \
  -d '{"name":"Categoria exemplo curl"}'
```

Atualizar categoria parcialmente:

```sh
curl -i -X PATCH "$BASE_URL/categories/1" \
  -H "Content-Type: application/json" \
  -d '{"name":"Mercado"}'
```

Excluir categoria:

```sh
curl -i -X DELETE "$BASE_URL/categories/1"
```

Uma categoria associada a despesas não pode ser excluída; a API retorna `409 Conflict`.

## Despesas

Os exemplos usam `userId` e `categoryId` iguais a `1`. Eles devem apontar para registros existentes. `amount` aceita valor decimal com até duas casas e é retornado como string para preservar a precisão.

Listar despesas:

```sh
curl -i "$BASE_URL/expenses"
```

Buscar despesa por ID:

```sh
curl -i "$BASE_URL/expenses/1"
```

Criar despesa:

```sh
curl -i -X POST "$BASE_URL/expenses" \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"categoryId":1,"amount":"15.90","date":"2026-12-12","description":"Almoço","paymentMethod":"PIX"}'
```

Atualizar despesa parcialmente:

```sh
curl -i -X PATCH "$BASE_URL/expenses/1" \
  -H "Content-Type: application/json" \
  -d '{"amount":"19.50","description":"Almoço e café"}'
```

Excluir despesa:

```sh
curl -i -X DELETE "$BASE_URL/expenses/1"
```

## Históricos de execução

`userId` aceita um ID existente ou `null`.

Listar históricos:

```sh
curl -i "$BASE_URL/execution-histories"
```

Buscar histórico por ID:

```sh
curl -i "$BASE_URL/execution-histories/1"
```

Criar histórico:

```sh
curl -i -X POST "$BASE_URL/execution-histories" \
  -H "Content-Type: application/json" \
  -d '{"userId":null,"state":"{\"intent\":\"data_query\"}"}'
```

Atualizar histórico parcialmente:

```sh
curl -i -X PATCH "$BASE_URL/execution-histories/1" \
  -H "Content-Type: application/json" \
  -d '{"state":"{\"intent\":\"expense_registration\"}"}'
```

Excluir histórico:

```sh
curl -i -X DELETE "$BASE_URL/execution-histories/1"
```

## Respostas comuns

- `GET` e `PATCH` retornam `200 OK`.
- `POST` retorna `201 Created` e o cabeçalho `Location` do novo recurso.
- `DELETE` retorna `204 No Content`.
- IDs inexistentes retornam `404 Not Found`; dados inválidos retornam `400 Bad Request`; conflitos de unicidade ou de relacionamento retornam `409 Conflict`.
