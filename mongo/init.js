// Execute no mongosh. A coleção valida os documentos de clientes.
db = db.getSiblingDB("bd2_estoque");

const regraClientes = {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["nome", "email", "telefone"],
      properties: {
        nome: {
          bsonType: "string",
          minLength: 2,
          maxLength: 100,
          description: "Nome obrigatório, entre 2 e 100 caracteres"
        },
        email: {
          bsonType: "string",
          pattern: "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$",
          description: "Email obrigatório com formato válido"
        },
        telefone: {
          bsonType: "string",
          pattern: "^[0-9]{10,11}$",
          description: "Telefone obrigatório com DDD e apenas números"
        }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
};

if (db.getCollectionInfos({ name: "clientes" }).length === 0) {
  db.createCollection("clientes", regraClientes);
} else {
  db.runCommand({ collMod: "clientes", ...regraClientes });
}

db.clientes.createIndex({ email: 1 }, { unique: true, name: "email_unico" });
