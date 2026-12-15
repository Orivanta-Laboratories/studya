module.exports = function hermesAsyncArrowRestParams({ types: t }) {
	return {
		name: "hermes-async-arrow-rest-params",
		visitor: {
			ArrowFunctionExpression(path) {
				const { node } = path;
				if (
					!node.async ||
					!node.params.some((param) => t.isRestElement(param))
				) {
					return;
				}

				const args = path.scope.generateUidIdentifier("args");
				const inner = t.arrowFunctionExpression(
					[t.arrayPattern(node.params)],
					node.body,
					true,
				);

				node.async = false;
				node.params = [t.restElement(t.cloneNode(args))];
				node.body = t.callExpression(inner, [t.cloneNode(args)]);
			},
		},
	};
};
