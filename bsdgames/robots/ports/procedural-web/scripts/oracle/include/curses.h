/*
 * Fake curses for the robots oracle harness.
 *
 * The upstream robots source (https://github.com/vattam/BSDGames/tree/master/robots)
 * is compiled unchanged against this header instead of <curses.h>. It keeps a
 * virtual 24x80 stdscr in memory so the harness can dump exactly what the
 * original would have painted, and so auto.c's winch()-based move finder sees
 * the same characters it sees on a real terminal.
 */
#ifndef ORACLE_FAKE_CURSES_H
#define ORACLE_FAKE_CURSES_H

#include <stdio.h>
#include <stdbool.h>

#ifndef TRUE
#define TRUE 1
#endif
#ifndef FALSE
#define FALSE 0
#endif

typedef struct { int dummy; } WINDOW;
extern WINDOW *stdscr;
extern int LINES, COLS;

WINDOW *initscr(void);
int endwin(void);
int cbreak(void);
int noecho(void);
int nonl(void);
WINDOW *newwin(int, int, int, int);
int delwin(WINDOW *);
int move(int, int);
int addch(int);
int mvaddch(int, int, int);
int addstr(const char *);
int printw(const char *, ...);
int refresh(void);
int clrtoeol(void);
int erase(void);
int leaveok(WINDOW *, bool);
int standout(void);
int standend(void);
int winch(WINDOW *);
int inch(void);
extern int fc_cury, fc_curx;
#define getyx(w, y, x) ((y) = fc_cury, (x) = fc_curx)

#endif
