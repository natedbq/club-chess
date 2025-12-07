import { Component, ViewChild } from "@angular/core";
import { Subject } from "rxjs";
import { Study, Book, Chapter, Page, pieceImagePaths, FENChar, CastleState, Color } from "../../chess-logic/models";
import { PositionService } from "../../services/position.service";
import { Coord } from "../chess-board/external-board-control.service";
import { StudyNavigationService } from "../study-navigation/study-navigation.service";
import { FENConverter } from "../../chess-logic/FENConverter";
import { Kanvas } from "../drawing/drawing-controls.component";


@Component({
  selector: 'app-plan-view',
  templateUrl: './plan-view.component.html',
  styleUrls: ['./plan-view.component.css']
})
export class PlanViewComponent {
    kanvas: Kanvas;
    study: Study | null = null;
    book: Book | null = null;
    chapter: Chapter | null = null;
    page: Page = new Page('');
    edit: boolean = false;
    editing = false;
    fastForward = false;
    hide = false;
    destroy$ = new Subject<void>();
    link = '';
  
    //editing fields
    
    public pieceImagePaths = pieceImagePaths;
      @ViewChild('chessBoard') chessBoardElement: any;
      draggingPieceFromBoard = false;
      whiteLongCastle = true;
      whiteShortCastle = true;
      blackLongCastle = true;
      blackShortCastle = true;
      whiteTurn = true;
      lastSelected = FENChar.WhitePawn;
      fen = '';
      fromX = -1;
      fromY = -1;
      toX = -1;
      toY = -1;
  
      enPassant: (null | Coord) = null;
      flipMode = true;
      public chessBoardView: (FENChar | null)[][] = new Array(8).fill(Array(8).fill(null));

  constructor(private studyNavService: StudyNavigationService){
      let study = this.studyNavService.getStudy();
      this.study = study;
      if(study){
        this.flipMode = study.perspective == Color.Black;
      }
      this.kanvas = new Kanvas("plan-view-canvas",.45,this.flipMode);
    this.studyNavService.moveDetail$.subscribe((move) => {
      let study = this.studyNavService.getStudy();
      this.study = study;
      if(study){
        this.flipMode = study.perspective == Color.Black;
        this.kanvas.setInvertedOrientation(this.flipMode);
      }
      console.log("Am i a zombie!?");
      if(move?.position){
        this.link = move.position.link;
        if(move.position.link != ''){
          let books = this.studyNavService.getBook();
          let page: Page | null = null;
          
          for(let b = 0; b < books.length && page == null; b++){
            for(let c = 0; c < books[b].chapters.length && page == null; c++){
              for(let p = 0; p < books[b].chapters[c].pages.length && page == null; p++){
                let  checkPage = books[b].chapters[c].pages[p];
                if(checkPage.id == move.position.link){
                  page = checkPage;
                  this.page = page;
                  this.book = books[b];
                  this.chapter = this.book.chapters[c];
                }
              }
            }
          }

          if(page){
            this.fen = this.page.fen;
            if(this.page.from && this.page.from != ''){
              this.fromX = 'abcdefgh'.indexOf(this.page.from[0]);
              this.fromY = parseInt(this.page.from[1]) - 1;
            }
            if(this.page.to && this.page.to != ''){
              this.toX = 'abcdefgh'.indexOf(this.page.to[0]);
              this.toY = parseInt(this.page.to[1]) - 1;
            }
            this.loadFromFEN();
            this.kanvas.openKanvas().then(() => {
              this.kanvas.setDrawData(this.page.plans);
              this.kanvas.draw();
            });
          }else{
            this.kanvas.clear();
            this.book = null;
          }
        }else{
            this.kanvas.clear();
            this.book = null;
        }
      }
    })
  }

  clear(){
    this.kanvas.openKanvas().then(() => {
            this.kanvas.clear();
            this.book = null;
            this.chapter = null;
            this.page = new Page('');
    });
  }

  isLastMove(x:number,y:number){
    return (this.fromX == x && this.fromY == y )|| (this.toX == x && this.toY == y);
  }

  flipBoard() {
          this.flipMode = !this.flipMode;
          this.kanvas.clear();
          this.kanvas.setInvertedOrientation(this.flipMode);
          this.kanvas.draw();
          this.page.whitePerspective = !this.flipMode;
          this.page.isDirty = true;
      }
  
      abs(n: number){
        return Math.abs(n);
      }
  

      loadFromFEN = () => {
            this.chessBoardView = [
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null],
                  [null,null,null,null,null,null,null,null]
              ];
              let row = 7;
      
              let parts = this.fen.split(" ");
              
              this.whiteTurn = parts[1] == 'w';
      
              let position = parts[0].split('/');
  
              if(parts[3] != '-'){
                this.enPassant = {
                  x: Math.abs('abcdefgh'.indexOf(parts[3][0]) - (this.flipMode ? 0 : 7)),
                  y: parseInt(parts[3][1]) - 1
                }
              }
      
              this.blackShortCastle = parts[2].includes('k');
              this.blackLongCastle = parts[2].includes('q');
              this.whiteShortCastle = parts[2].includes('K');
              this.whiteLongCastle = parts[2].includes('Q');
      
              [...position].forEach((r, i) => {
                  let piece: FENChar | null = null;
                  let col = 0;
                  [...r].forEach(c => {
                      piece = null;
                      switch(c){
                          case "p":
                              piece = FENChar.BlackPawn;
                              break;
                          case "n":
                              piece = FENChar.BlackKnight;
                              break;
                          case "b":
                              piece = FENChar.BlackBishop;
                              break;
                          case "r":
                              piece = FENChar.BlackRook;
                              break;
                          case "q":
                              piece = FENChar.BlackQueen;
                              break;
                          case "k":
                              piece = FENChar.BlackKing;
                              break;
                          case "P":
                              piece = FENChar.WhitePawn;
                              break;
                          case "N":
                              piece = FENChar.WhiteKnight;
                              break;
                          case "B":
                              piece = FENChar.WhiteBishop;
                              break;
                          case "R":
                              piece = FENChar.WhiteRook;
                              break;
                          case "Q":
                              piece = FENChar.WhiteQueen;
                              break;
                          case "K":
                              piece = FENChar.WhiteKing
                              break;
      
                      }
                      if(/\d+/.test(c)){
                          let n = Number(c);
                          for(let x = 0; x < n; x++){
                              this.chessBoardView[row][col] = piece;
                              col++;
                          }
                      }else{
                          this.chessBoardView[row][col] = piece;
                          col++;
                      }
                  });
                  row--;
              });
      }
  
      async copyFEN(){
          try {
              await navigator.clipboard.writeText(this.fen);
          } catch (err) {
              console.error("Failed to copy:", err);
          }
      }
}