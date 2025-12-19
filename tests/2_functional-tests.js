const chaiHttp = require("chai-http");
const chai = require("chai");
const assert = chai.assert;
const server = require("../server");

chai.use(chaiHttp);

suite("Functional Tests", function () {
  let threadId;
  let replyId;

  test("Create a new thread", function (done) {
    chai
      .request(server)
      .post("/api/threads/testboard")
      .send({ text: "Test Thread", delete_password: "pass" })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  test("View 10 most recent threads", function (done) {
    chai
      .request(server)
      .get("/api/threads/testboard")
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        threadId = res.body[0]._id;
        done();
      });
  });

  test("Create a new reply", function (done) {
    chai
      .request(server)
      .post("/api/replies/testboard")
      .send({
        thread_id: threadId,
        text: "Test reply",
        delete_password: "pass",
      })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  test("View a single thread with all replies", function (done) {
    chai
      .request(server)
      .get(`/api/replies/testboard?thread_id=${threadId}`)
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body.replies);
        replyId = res.body.replies[0]._id;
        done();
      });
  });

  test("Delete reply with incorrect password", function (done) {
    chai
      .request(server)
      .delete("/api/replies/testboard")
      .send({
        thread_id: threadId,
        reply_id: replyId,
        delete_password: "wrong",
      })
      .end(function (err, res) {
        assert.equal(res.text, "incorrect password");
        done();
      });
  });

  test("Delete reply with correct password", function (done) {
    chai
      .request(server)
      .delete("/api/replies/testboard")
      .send({ thread_id: threadId, reply_id: replyId, delete_password: "pass" })
      .end(function (err, res) {
        assert.equal(res.text, "success");
        done();
      });
  });

  test("Report a reply", function (done) {
    chai
      .request(server)
      .put("/api/replies/testboard")
      .send({ thread_id: threadId, reply_id: replyId })
      .end(function (err, res) {
        assert.equal(res.text, "reported");
        done();
      });
  });

  test("Delete thread with incorrect password", function (done) {
    chai
      .request(server)
      .delete("/api/threads/testboard")
      .send({ thread_id: threadId, delete_password: "wrong" })
      .end(function (err, res) {
        assert.equal(res.text, "incorrect password");
        done();
      });
  });

  test("Delete thread with correct password", function (done) {
    chai
      .request(server)
      .delete("/api/threads/testboard")
      .send({ thread_id: threadId, delete_password: "pass" })
      .end(function (err, res) {
        assert.equal(res.text, "success");
        done();
      });
  });

  test("Report a thread", function (done) {
    // Create a new thread first
    chai
      .request(server)
      .post("/api/threads/testboard")
      .send({ text: "Thread to report", delete_password: "pass" })
      .end(function (err, res) {
        chai
          .request(server)
          .get("/api/threads/testboard")
          .end(function (err, res) {
            const newThreadId = res.body[0]._id;
            chai
              .request(server)
              .put("/api/threads/testboard")
              .send({ thread_id: newThreadId })
              .end(function (err, res) {
                assert.equal(res.text, "reported");
                done();
              });
          });
      });
  });
});
