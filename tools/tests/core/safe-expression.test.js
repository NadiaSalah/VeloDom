import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateExpression,
  ExpressionSyntaxError,
  parseExpression
} from "../../../packages/velodom/src/expression/index.ts";

test("safe expressions preserve operator precedence and conditionals", () => {
  const scope = {
    state: {
      count: 2,
      active: true
    }
  };

  assert.equal(evaluateExpression("count + 3 * 2", scope), 8);
  assert.equal(
    evaluateExpression("active && count > 1 ? 'ready' : 'wait'", scope),
    "ready"
  );
});

test("safe expressions create object and array values", () => {
  const value = evaluateExpression(
    "{ params: { id: postId }, tags: ['html', 'compiler'], autoState: true }",
    {
      state: {
        postId: 7
      }
    }
  );

  assert.deepEqual(value, {
    params: {
      id: 7
    },
    tags: [
      "html",
      "compiler"
    ],
    autoState: true
  });
});

test("optional member access and safe global calls work", () => {
  const scope = {
    state: {
      post: null,
      result: [
        {
          title: "VeloDom"
        }
      ]
    }
  };

  assert.equal(
    evaluateExpression("post?.title || 'Waiting'", scope),
    "Waiting"
  );
  assert.equal(
    evaluateExpression("result?.[0]?.title", scope),
    "VeloDom"
  );
  assert.equal(
    evaluateExpression("Array.isArray(result) && Boolean(result.length)", scope),
    true
  );
});

test("method calls retain their receiver", () => {
  assert.equal(
    evaluateExpression("post.body.slice(0, 4)", {
      state: {
        post: {
          body: "compiler"
        }
      }
    }),
    "comp"
  );
});

test("event directives expose $event without allowing event mutation", () => {
  const event = { target: { value: "reader" } };
  const values = [];
  const scope = {
    event,
    state: { remember(value) { values.push(value); } }
  };
  evaluateExpression("remember($event.target.value)", scope);
  assert.deepEqual(values, ["reader"]);
  assert.equal(evaluateExpression("event.target.value", scope), "reader");
  assert.throws(() => evaluateExpression("$event.target.value++", scope),
    /only change application state/);
});

test("template literals are evaluated from AST nodes", () => {
  assert.equal(
    evaluateExpression("`Post #${post.id}: ${post.title}`", {
      state: {
        post: {
          id: 7,
          title: "Compiler"
        }
      }
    }),
    "Post #7: Compiler"
  );
});

test("unsafe members and unsupported syntax are rejected", () => {
  assert.throws(
    () => evaluateExpression("value.constructor", {
      state: {
        value: {}
      }
    }),
    /not allowed/
  );
  assert.throws(
    () => parseExpression("Function('return 1')()"),
    error => (
      error instanceof ExpressionSyntaxError
      && error.code === "VD_EXPRESSION_IDENTIFIER_BLOCKED"
    )
  );
  assert.throws(
    () => evaluateExpression("value['con' + 'structor']", {
      state: {
        value: {}
      }
    }),
    /not allowed/
  );
  assert.throws(
    () => parseExpression("el.ownerDocument.defaultView.setTimeout('x')"),
    error => (
      error instanceof ExpressionSyntaxError
      && error.code === "VD_EXPRESSION_MEMBER_BLOCKED"
    )
  );
  assert.throws(
    () => parseExpression("items.map(item => item.id)"),
    error => error instanceof ExpressionSyntaxError
  );
  assert.throws(
    () => evaluateExpression("missingValue", {
      state: {}
    }),
    /missingValue is not defined/
  );
});

test("optional chains skip subsequent members, calls and computed keys only when nullish", () => {
  let effects = 0;
  const scope = {
    state: {
      user: null,
      missing: undefined,
      bump() { effects++; return "name"; }
    }
  };
  for (const expression of [
    "user?.profile.name",
    "user?.profile[bump()]",
    "user?.getName(bump()).length",
    "missing?.()[bump()]",
    "user?.getName()()",
    "user?.[bump()].length",
    "missing?.(bump()).length",
    "user?.name(bump())"
  ]) {
    assert.equal(evaluateExpression(expression, scope), undefined, expression);
  }
  assert.equal(effects, 0);
  assert.equal(evaluateExpression("user?.profile.name ?? 'Guest'", scope), "Guest");
  assert.deepEqual(evaluateExpression("[user?.profile.name]", scope), [undefined]);
  assert.deepEqual(evaluateExpression("{name: user?.profile.name}", scope), {name: undefined});
  assert.equal(evaluateExpression("typeof user?.profile.name", scope), "undefined");
  assert.equal(evaluateExpression("`name: ${user?.profile.name}`", scope), "name: undefined");
  assert.equal(evaluateExpression("user?.profile.name === undefined", scope), true);
  assert.equal(evaluateExpression("user?.profile.name || bump()", scope), "name");
  assert.equal(effects, 1);
});

test("optional chains retain receiver and evaluate keys and arguments once when present", () => {
  let effects = 0;
  const user = {
    name: "VeloDom",
    getName(suffix) { return this.name + suffix; }
  };
  const scope = {state: {user, key() { effects++; return "getName"; },
    suffix() { effects++; return "!"; } }};
  assert.equal(evaluateExpression("user?.[key()](suffix()).length", scope), 8);
  assert.equal(effects, 2);
  assert.equal(evaluateExpression("user.getName?.(suffix()).length", scope), 8);
  assert.equal(effects, 3);
  assert.equal(evaluateExpression("(user?.getName)(suffix())", scope), "VeloDom!");
  assert.equal(effects, 4);
});

test("optional chains stop at parentheses and do not hide genuine errors", () => {
  const scope = {state: {user: null, present: {profile: null, getName() {}},
    falsy: false, empty: "", zero: 0, bump() { throw new Error("unexpected"); } }};
  assert.throws(() => evaluateExpression("(user?.profile).name", scope), /Cannot read/);
  assert.throws(() => evaluateExpression("(user?.getName)()", scope), /not callable/);
  assert.throws(() => evaluateExpression("(user?.getName()).length", scope), /Cannot read/);
  assert.equal(evaluateExpression("(user?.getName)?.(bump())", scope), undefined);
  assert.equal(evaluateExpression("(user?.profile)?.name", scope), undefined);
  assert.throws(() => evaluateExpression("present?.profile.name", scope), /Cannot read/);
  assert.throws(() => evaluateExpression("present?.getName().length", scope), /Cannot read/);
  assert.throws(() => evaluateExpression("present?.unknown()", scope), /not callable/);
  assert.equal(evaluateExpression("present?.unknown?.()", scope), undefined);
  assert.equal(evaluateExpression("falsy?.valueOf()", scope), false);
  assert.equal(evaluateExpression("empty?.length", scope), 0);
  assert.equal(evaluateExpression("zero?.valueOf()", scope), 0);
  assert.throws(() => evaluateExpression("absent?.profile", scope), /not defined/);
});

test("optional chains preserve blocked members and state mutation restrictions", () => {
  const scope = {state: {user: null, present: {profile: {name: 1}}}};
  assert.throws(() => evaluateExpression("user?.constructor.name", scope), /not allowed/);
  assert.throws(() => evaluateExpression("present?.['con' + 'structor'].name", scope), /not allowed/);
  assert.throws(() => evaluateExpression("user?.profile.name++", scope), ExpressionSyntaxError);
  assert.throws(() => evaluateExpression("present?.profile.name++", scope), ExpressionSyntaxError);
  assert.throws(() => evaluateExpression("(present?.profile.name)++", scope), ExpressionSyntaxError);
  assert.equal(evaluateExpression("(present?.profile).name++", scope), 1);
  assert.equal(scope.state.present.profile.name, 2);
  assert.equal(evaluateExpression("present.profile.name++", scope), 2);
  assert.equal(scope.state.present.profile.name, 3);
});

test("postfix state updates resolve computed keys and getters once", () => {
  let keyCalls = 0;
  let reads = 0;
  let count = 1;
  const item = {get count() { reads++; return count; }, set count(value) { count = value; }};
  const state = {item, key() { return keyCalls++ === 0 ? "count" : "wrong"; }};
  assert.equal(evaluateExpression("item[key()]++", {state}), 1);
  assert.equal(count, 2);
  assert.equal(reads, 1);
  assert.equal(keyCalls, 1);
  assert.equal(Object.hasOwn(item, "wrong"), false);
});
