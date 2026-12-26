db.getSiblingDB("reclamation_db").createUser({
    user: "claims",
    pwd: process.env.CLAIMS_PASSWORD,
    roles: [{ role: "readWrite", db: "reclamation_db" }]
});
