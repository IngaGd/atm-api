import express from "express";

const PORT = 3000;

const server = express();
server.use(express.json());

server.listen(3000, () => {
  console.log(`Server is listening on port ${PORT}`);
});
