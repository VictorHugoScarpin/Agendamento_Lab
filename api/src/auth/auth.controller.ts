import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Public, UsuarioAtual, UsuarioLogado } from '../common/decorators';
import { LoginDto, RegistrarDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('cadastro')
  cadastrar(@Body() dto: RegistrarDto) {
    return this.auth.registrar(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('eu')
  eu(@UsuarioAtual() usuario: UsuarioLogado) {
    return usuario;
  }
}
