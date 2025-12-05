import { Component, HostListener } from '@angular/core';
import { PositionService } from '../../services/position.service';
import { SettingsService } from '../settings/settings.service';
import { StudyNavigationService } from '../study-navigation/study-navigation.service';
import { Move, Position } from '../../chess-logic/models';
import { DrawingService } from './drawing.service';
import { ActivateStudyService } from '../study/activate-study.service';

@Component({
  selector: 'app-drawing-controls',
  templateUrl: './drawing-controls.component.html',
  styleUrls: ['./drawing-controls.component.css']
})
export class DrawingControlsComponent {
  shape: string = 'none';
  color: string = 'red'
  colors = [
    'green','yellow','orange','red','purple','dark-blue'
  ];

  constructor(private drawingService: DrawingService){
  }

  isDrawing(){
    let controls = document.getElementById("planning-controls");
    if(controls){
      return !!(
        controls.offsetWidth ||
        controls.offsetHeight ||
        controls.getClientRects().length
      );
    }

    return false;
  }

  @HostListener('window:mousedown', ['$event'])
  onGlobalMouseDown(event: MouseEvent) {
    if(this.isDrawing())
      this.drawingService.start(event.clientX, event.clientY);
  }

  @HostListener('window:mouseup', ['$event'])
  onGlobalMouseUp(event: MouseEvent) {
    if(this.isDrawing())
      this.drawingService.stop(event.clientX, event.clientY);
  }
  
  undo(){
    this.drawingService.undo();
  }

  select(shape: string){
  }

  selectColor(color: string){
    this.color = color;
    this.drawingService.setColor(color);
  }
}
