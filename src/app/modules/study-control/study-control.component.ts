import { Component } from "@angular/core";
import { ActivateStudyService } from "../study/activate-study.service";
import { FloatingImageService } from "../../services/floating-image/floating-image.service";
import { Router } from "@angular/router";
import { MoveDelegation, MoveDelegator } from "../../chess-logic/moveDelegator";
import { StudyNavigationService } from "../study-navigation/study-navigation.service";
import { StudyService } from "../../services/study.service";
import { ExternalBoardControlService } from "../chess-board/external-board-control.service";
import { Color } from "../../chess-logic/models";
import { Kanvas } from "../drawing/drawing-controls.component";

@Component({
  selector: 'app-study-control',
  templateUrl: './study-control.component.html',
  styleUrls: ['./study-control.component.css']
})
export class StudyControlComponent {
    active = false;
    kanvas: Kanvas;

    constructor(private router: Router, private activateStudyService: ActivateStudyService, private floatingImageService: FloatingImageService,
        private studyNavService: StudyNavigationService, private studyService: StudyService
    ){
        this.kanvas = new Kanvas("hint-layer",1,false);
        activateStudyService.play$.subscribe((p) => {
            this.active = p;
        });

        this.router.events.subscribe(event => {
            this.activateStudyService.stopStudy();
            MoveDelegator.clear();
            
        });
        this.studyNavService.moveDetail$.subscribe((m) => {
            console.log("Am I a zombie!?");
            this.kanvas.setInvertedOrientation(this.studyNavService.getStudy()?.perspective == Color.Black);
            this.kanvas.openKanvas().then(() => {
                this.kanvas.clear();
            })
        });
    }

    public startStudy(){
        this.activateStudyService.startStudy();
        const study = this.studyNavService.getStudy();
        if(study?.id){
            this.studyService.study(study.id).subscribe();
        }
    }

    public stopStudy(){
        this.activateStudyService.stopStudy();
        this.floatingImageService.hideImage();
    }

    public hint(){
        let hints: string[] = [];
        let move = this.studyNavService.getPointer()?.pointer;
        if(move){
            move.positions.forEach(p => {
                if(p.move?.from && !hints.includes(p.move.from)){
                    hints.push(p.move.from);
                    let x = "abcdefgh".indexOf(p.move.from[0]);
                    let y = (Number(p.move.from[1]) - 1);

                    if(this.studyNavService.getStudy()?.perspective == Color.White){
                        y = 7 - y;
                    }else{
                        x = 7 - x;
                    }

                    this.kanvas.openKanvas().then(() => {
                        this.kanvas.drawHint(x,y);
                    });
                }
            });
        }
    }
}
