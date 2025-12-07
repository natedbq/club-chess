import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { Move, Position } from '../../chess-logic/models';
import { MatDialog } from '@angular/material/dialog';
import { StudyNavigationService } from '../study-navigation/study-navigation.service';
import { PositionService } from '../../services/position.service';
import { PositionLinkSetupComponent } from '../dialogs/position-link-setup/position-link-setup.component';

@Component({
  selector: 'app-move-controls',
  templateUrl: './move-controls.component.html',
  styleUrls: ['./move-controls.component.css']
})
export class MoveControlsComponent {

  move: Move | null = null;
  position: Position | null = null;
  positionIsActive: boolean | null = null;
  loaded = false;

  constructor(private dialog: MatDialog, private positionService: PositionService, private navService: StudyNavigationService){

    this.navService.study$.subscribe((s) => {
      if(s == null){
        this.loaded = false;
      }else{
        this.loaded = true;
      }
    })
    this.navService.moveDetail$.subscribe((s) => {
      if(s){
        this.move = s.move;
        this.position = s.position ?? null;
        if(this.position){
          this.positionIsActive = this.position.isActive;
        }
        
      }
    });

  }

  createLink(){
    console.log("link");
    this.dialog.open(PositionLinkSetupComponent, {data: { position: this.position, link: true }});
  }

  
  createPage(){
    this.dialog.open(PositionLinkSetupComponent, {data: { position: this.position, link: false }});
  }

  ignore = (): void => {
    if(this.position){
      if(this.position.move?.name == "-"){
        alert("Error: cannot deactivate the root position.");
        return;
      }
      this.position.isActive = !this.position.isActive;
      this.position.isDirty = true;
    }
  }

  isPreview = (): boolean => {
    return this.loaded && this.navService.getStudy()?.summaryFEN == this.move?.fen;
  }

  setFEN = (): void => {
    this.navService.setSummaryFEN();
  }

  delete = (): void => {
    if(this.canDelete()){
      this.navService.deleteCurrentPosition();
    }
  }
  
  canDelete = () => {
    return (this.move?.name ?? '-') !== '-';
  }
  
}