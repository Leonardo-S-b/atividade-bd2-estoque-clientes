# Modelo ER

```mermaid
erDiagram
    CATEGORIAS ||--o{ PRODUTOS : classifica
    VENDAS ||--|{ ITENS_VENDA : contem
    PRODUTOS ||--o{ ITENS_VENDA : aparece_em
    CATEGORIAS {
        int id PK
        varchar nome
    }
    PRODUTOS {
        int id PK
        varchar nome
        decimal preco
        int estoque
        int categoria_id FK
    }
    VENDAS {
        int id PK
        varchar cliente_mongo_id
        datetime data_venda
        decimal total
    }
    ITENS_VENDA {
        int id PK
        int venda_id FK
        int produto_id FK
        int quantidade
        decimal preco_unitario
    }
```

`cliente_mongo_id` guarda o ID do cliente no MongoDB, por isso não é uma chave estrangeira do MySQL.
