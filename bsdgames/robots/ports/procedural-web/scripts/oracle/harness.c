/*
 * robots oracle harness.
 *
 * Links the UNMODIFIED upstream robots source
 * (https://github.com/vattam/BSDGames/tree/master/robots) against:
 *   - a fake curses (virtual 24x80 stdscr, see include/curses.h),
 *   - getchar()  -> the next byte of stdin; byte 0x01 means "3 seconds passed"
 *                   (the SIGALRM of -r real-time mode fires while blocked),
 *   - getpid()   -> $SEED, so srand(getpid()) becomes srand(SEED),
 *   - sleep/usleep/alarm -> no-ops,
 * and wraps make_level / move_robots / score / quit to write one JSON object
 * per event to $DUMP. scripts/oracle/capture.mjs drives it under WSL and the
 * port's tests replay the same bytes through src/engine and compare.
 *
 * Per-file renames (see capture.mjs) make the original definitions
 * orig_make_level / orig_move_robots / orig_score / orig_quit.
 */
#include <stdarg.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <setjmp.h>
#include "robots.h"

/* ---------------------------------------------------------------- curses */

WINDOW fc_win, *stdscr = &fc_win;
int LINES = 24, COLS = 80;
int fc_cury = 0, fc_curx = 0;
static char scr[24][80];

WINDOW *initscr(void) { memset(scr, ' ', sizeof scr); LINES = 24; COLS = 80; return stdscr; }
int endwin(void) { return 0; }
int cbreak(void) { return 0; }
int noecho(void) { return 0; }
int nonl(void) { return 0; }
WINDOW *newwin(int a, int b, int c, int d) { (void)a; (void)b; (void)c; (void)d; return stdscr; }
int delwin(WINDOW *w) { (void)w; return 0; }
int refresh(void) { return 0; }
int leaveok(WINDOW *w, bool b) { (void)w; (void)b; return 0; }
int standout(void) { return 0; }
int standend(void) { return 0; }
int move(int y, int x) {
	if (y < 0 || y >= 24 || x < 0 || x >= 80) return -1;
	fc_cury = y; fc_curx = x; return 0;
}
int addch(int c) {
	if (fc_cury < 0 || fc_cury >= 24) return -1;
	scr[fc_cury][fc_curx] = (char)c;
	if (++fc_curx >= 80) { fc_curx = 0; if (fc_cury < 23) fc_cury++; }
	return 0;
}
int mvaddch(int y, int x, int c) { if (move(y, x) < 0) return -1; return addch(c); }
int addstr(const char *s) { while (*s) addch((unsigned char)*s++); return 0; }
int printw(const char *fmt, ...) {
	char buf[512]; va_list ap; va_start(ap, fmt); vsnprintf(buf, sizeof buf, fmt, ap); va_end(ap);
	return addstr(buf);
}
int clrtoeol(void) { for (int x = fc_curx; x < 80; x++) scr[fc_cury][x] = ' '; return 0; }
int erase(void) { memset(scr, ' ', sizeof scr); fc_cury = fc_curx = 0; return 0; }
int winch(WINDOW *w) { (void)w; return (unsigned char)scr[fc_cury][fc_curx]; }
int inch(void) { return (unsigned char)scr[fc_cury][fc_curx]; }

/* ------------------------------------------------------------------ dump */

static FILE *out;

static void dump_screen(void) {
	fputs(",\"screen\":[", out);
	for (int y = 0; y < 24; y++) {
		fputc('"', out);
		for (int x = 0; x < 80; x++) {
			char c = scr[y][x];
			if (c == '"' || c == '\\') fputc('\\', out);
			fputc(c, out);
		}
		fputc('"', out);
		if (y < 23) fputc(',', out);
	}
	fputc(']', out);
}

static void dump(const char *ev) {
	if (!out) return;
	fprintf(out, "{\"e\":\"%s\",\"level\":%d,\"score\":%u,\"nr\":%d,\"ns\":%d,\"my\":[%d,%d]"
	    ",\"dead\":%d,\"waiting\":%d,\"wb\":%d,\"count\":%d,\"running\":%d",
	    ev, Level, (unsigned)Score, Num_robots, Num_scrap, My_pos.y, My_pos.x,
	    Dead ? 1 : 0, Waiting ? 1 : 0, Wait_bonus, Count, Running ? 1 : 0);
	fputs(",\"robots\":[", out);
	for (int i = 0; i < MAXROBOTS; i++)
		fprintf(out, "%s[%d,%d]", i ? "," : "", Robots[i].y, Robots[i].x);
	fputs("],\"scrap\":[", out);
	for (int i = 0; i < Num_scrap; i++)
		fprintf(out, "%s[%d,%d]", i ? "," : "", Scrap[i].y, Scrap[i].x);
	fputc(']', out);
	dump_screen();
	fputs("}\n", out);
	fflush(out);
}

static void at_exit(void) { dump("exit"); if (out) fclose(out); out = NULL; }

/* ----------------------------------------------------------------- hooks */

void orig_make_level(void);
void orig_move_robots(int);
void orig_score(int);
void orig_quit(int) __attribute__((__noreturn__));

void make_level(void) { orig_make_level(); dump("level"); }

void move_robots(int was_sig) {
	/* orig_move_robots(TRUE) would longjmp before we could dump; the only
	 * difference of was_sig is that refresh + longjmp, so replay it here. */
	orig_move_robots(FALSE);
	dump(was_sig ? "tick" : "turn");
	if (was_sig && (Dead || Num_robots <= 0))
		longjmp(End_move, 0);
}

void score(int fd) { dump("end"); orig_score(fd); }

void quit(int d) { dump("quit"); orig_quit(d); }

int fake_getchar(void) {
	for (;;) {
		int c = getchar();
		if (c == EOF) { dump("eof"); exit(0); }
		if (c == 1) {
			if (out) fprintf(out, "{\"e\":\"alarm\"}\n");
			move_robots(TRUE);	/* SIGALRM while blocked in getchar */
			continue;
		}
		if (out) { fprintf(out, "{\"e\":\"key\",\"c\":%d}\n", c); fflush(out); }
		return c;
	}
}

pid_t fake_getpid(void) { const char *s = getenv("SEED"); return s ? (pid_t)atoi(s) : 1; }
unsigned int fake_sleep(unsigned int s) { (void)s; return 0; }
int fake_usleep(useconds_t u) { (void)u; return 0; }
unsigned int fake_alarm(unsigned int s) { (void)s; return 0; }

__attribute__((constructor)) static void open_dump(void) {
	const char *p = getenv("DUMP");
	if (p) out = fopen(p, "w");
	atexit(at_exit);
}
