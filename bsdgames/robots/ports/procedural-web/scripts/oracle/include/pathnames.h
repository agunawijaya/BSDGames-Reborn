/* The oracle never records scores: an unopenable score file makes score()
 * return early, exactly as the original does when the file is missing. */
#define	_PATH_SCORE	"/nonexistent/robots.scores"
